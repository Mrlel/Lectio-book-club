import { useCallback, useEffect, useRef } from 'react'

/** Ce que le lecteur a mesuré d'une séance de lecture. */
export interface BilanLecture {
  /** Début de la séance (ISO 8601). */
  debut: string
  /** Minutes de lecture active (onglet visible, lecteur actif). */
  minutes: number
  pageDebut: number
  /** Page la plus avancée affichée (la page de droite en double page). */
  pageFin: number
  /** Nombre de pages du fichier PDF. */
  totalPages: number | null
}

/** Au-delà de 5 minutes sans geste, on considère que le lecteur s'est absenté. */
export const INACTIVITE_MS = 5 * 60_000
/** En dessous de 2 minutes, on a feuilleté le livre : aucune séance n'est proposée. */
export const SEUIL_MINUTES = 2
const TIC_MS = 10_000

const cleBrouillon = (entreeId: string) => `lectio.lecture-en-cours.${entreeId}`

/** Lecture interrompue par la fermeture de l'onglet, à proposer à la prochaine ouverture. */
export function lireBrouillon(entreeId: string): BilanLecture | null {
  try {
    const brut = localStorage.getItem(cleBrouillon(entreeId))
    const bilan = brut ? (JSON.parse(brut) as BilanLecture) : null

    // Au-delà d'une semaine, le souvenir de la séance est trop flou pour la proposer.
    if (bilan && Date.now() - new Date(bilan.debut).getTime() < 7 * 86_400_000) return bilan
  } catch {
    // Stockage indisponible ou valeur illisible : rien à proposer.
  }
  oublierBrouillon(entreeId)

  return null
}

export function oublierBrouillon(entreeId: string): void {
  try {
    localStorage.removeItem(cleBrouillon(entreeId))
  } catch {
    // Stockage indisponible.
  }
}

interface Etat {
  debut: Date
  actifMs: number
  dernierTic: number
  derniereActivite: number
  visible: boolean
  pageDebut: number
  pageFin: number
  totalPages: number | null
}

const nouvelEtat = (page: number, totalPages: number | null = null): Etat => ({
  debut: new Date(Date.now()),
  actifMs: 0,
  dernierTic: Date.now(),
  derniereActivite: Date.now(),
  visible: typeof document === 'undefined' || document.visibilityState === 'visible',
  pageDebut: page,
  pageFin: page,
  totalPages,
})

/**
 * Mesure une séance dans le lecteur : temps de lecture *active* (onglet
 * visible et geste depuis moins de 5 minutes) et pages parcourues. Rien
 * n'est enregistré sans l'accord du lecteur : le bilan sert à préremplir la
 * séance qu'on lui propose. Si l'onglet est fermé en cours de lecture, le
 * bilan est mis de côté sur l'appareil pour être proposé à la réouverture.
 */
export function useSuiviLecture(entreeId: string, pageDepart: number) {
  const etat = useRef<Etat>(nouvelEtat(pageDepart))

  /** Ajoute au temps actif l'intervalle écoulé depuis le dernier relevé. */
  const releve = useCallback(() => {
    const e = etat.current
    const maintenant = Date.now()
    const absent = maintenant - e.derniereActivite > INACTIVITE_MS

    if (e.visible && !absent) e.actifMs += maintenant - e.dernierTic
    e.dernierTic = maintenant
  }, [])

  const bilan = useCallback((): BilanLecture => {
    releve()
    const e = etat.current

    return {
      debut: e.debut.toISOString(),
      minutes: Math.round(e.actifMs / 60_000),
      pageDebut: e.pageDebut,
      pageFin: e.pageFin,
      totalPages: e.totalPages,
    }
  }, [releve])

  useEffect(() => {
    const activite = () => {
      releve()
      etat.current.derniereActivite = Date.now()
    }
    const visibilite = () => {
      releve()
      etat.current.visible = document.visibilityState === 'visible'
      if (etat.current.visible) etat.current.derniereActivite = Date.now()
    }
    const fermeture = () => {
      const mesure = bilan()
      if (mesure.minutes >= SEUIL_MINUTES) {
        try {
          localStorage.setItem(cleBrouillon(entreeId), JSON.stringify(mesure))
        } catch {
          // Stockage plein ou indisponible : la séance est perdue, sans gêner la fermeture.
        }
      }
    }

    const intervalle = setInterval(releve, TIC_MS)
    const gestes = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    gestes.forEach((nom) => window.addEventListener(nom, activite, { passive: true }))
    document.addEventListener('visibilitychange', visibilite)
    window.addEventListener('pagehide', fermeture)

    return () => {
      clearInterval(intervalle)
      gestes.forEach((nom) => window.removeEventListener(nom, activite))
      document.removeEventListener('visibilitychange', visibilite)
      window.removeEventListener('pagehide', fermeture)
    }
  }, [entreeId, releve, bilan])

  /** Page tournée : c'est aussi un geste de lecture. */
  const signalerPage = useCallback(
    (page: number, total: number, double = false) => {
      releve()
      const e = etat.current
      e.derniereActivite = Date.now()
      e.totalPages = total
      // En double page, la page de droite est lue aussi (sauf la couverture, seule).
      const visible = double && page > 1 ? Math.min(page + 1, total) : page
      e.pageFin = Math.max(e.pageFin, visible)
    },
    [releve],
  )

  /** Nouvelle séance à partir de la page où l'on se trouve. */
  const reinitialiser = useCallback(() => {
    const { pageFin, totalPages } = etat.current
    etat.current = nouvelEtat(pageFin, totalPages)
  }, [])

  return { bilan, signalerPage, reinitialiser }
}
