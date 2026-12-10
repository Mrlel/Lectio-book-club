import { useSyncExternalStore } from 'react'

export type TonToast = 'succes' | 'erreur' | 'info'

export interface Toast {
  id: number
  ton: TonToast
  texte: string
  /** Précision facultative, sous le message. */
  detail?: string
  /** Lien facultatif (ex. « Voir » une notification). */
  lien?: { vers: string; libelle: string }
}

type Options = Omit<Toast, 'id' | 'ton' | 'texte'>

/** Au-delà, les plus anciens s'effacent : l'écran ne se couvre pas de messages. */
const MAXIMUM = 3

let toasts: Toast[] = []
let compteur = 0
const abonnes = new Set<() => void>()

function publier(suivants: Toast[]) {
  toasts = suivants
  abonnes.forEach((rappel) => rappel())
}

function ajouter(ton: TonToast, texte: string, options: Options = {}) {
  compteur += 1
  publier([...toasts, { id: compteur, ton, texte, ...options }].slice(-MAXIMUM))

  return compteur
}

/**
 * Messages éphémères (« toasts ») : confirmations, erreurs ponctuelles,
 * nouvelles notifications. Appelables partout, même hors composant.
 */
export const toast = {
  succes: (texte: string, options?: Options) => ajouter('succes', texte, options),
  erreur: (texte: string, options?: Options) => ajouter('erreur', texte, options),
  info: (texte: string, options?: Options) => ajouter('info', texte, options),
  fermer: (id: number) => publier(toasts.filter((element) => element.id !== id)),
  /** Retire tous les messages (changement de compte, tests). */
  vider: () => publier([]),
}

function sAbonner(rappel: () => void) {
  abonnes.add(rappel)

  return () => abonnes.delete(rappel)
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    sAbonner,
    () => toasts,
    () => toasts,
  )
}
