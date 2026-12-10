import { PageFlip } from 'page-flip'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { estAnnulation, messageErreurPdf, ouvrirPdf, rendrePage, viderCanevas } from '../pdf'
import { CommandesLecteur } from './CommandesLecteur'
import { NIVEAUX_ZOOM } from '../zoom'
import { CommandesZoom, PageZoomee } from './Zoom'
import '../lecteur.css'

interface PageDuLivre {
  element: HTMLDivElement
  canevas: HTMLCanvasElement
  /** Largeur (px CSS) à laquelle la page est rendue ; 0 : non rendue. */
  largeur: number
  tache: RenderTask | null
}

interface Props {
  /** Adresse du PDF (API, même origine). */
  url: string
  /** Page où reprendre (1 = première). */
  pageInitiale?: number
  /** Page courante (1 = première) et nombre de pages. */
  /** `double` : deux pages affichées côte à côte (la page de droite est lue aussi). */
  onPageChange?: (page: number, total: number, double: boolean) => void
}

/** Pages rendues autour de la page courante ; au-delà, leur mémoire est libérée. */
const AVANT = 2
const APRES = 3
const CONSERVEES = 6

const mouvementReduit = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Lecteur PDF à pages tournées (page-flip + PDF.js) : deux pages côte à côte
 * quand la place le permet, une seule sur mobile ; pages tournées au doigt,
 * à la souris (coins), au clavier ou par les commandes.
 *
 * Les pages sont des canevas : le texte n'y est ni sélectionnable ni
 * cherchable (le lecteur du navigateur, accessible depuis l'en-tête, le
 * permet).
 */
export function LecteurPdf({ url, pageInitiale = 1, onPageChange }: Props) {
  const hote = useRef<HTMLElement>(null)
  const livre = useRef<PageFlip | null>(null)
  const [etat, setEtat] = useState<'chargement' | 'pret' | 'erreur'>('chargement')
  const [progression, setProgression] = useState<number | null>(null)
  const [erreur, setErreur] = useState('')
  const [page, setPage] = useState(pageInitiale)
  const [total, setTotal] = useState(0)
  const [double, setDouble] = useState(false)
  const [essai, setEssai] = useState(0)
  // Zoom : 1 = le livre ajusté à l'écran ; au-delà, la page courante agrandie.
  const [zoom, setZoom] = useState(1)
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  // Largeur d'une page du livre au moment du zoom : base des agrandissements.
  const [largeurPage, setLargeurPage] = useState(0)
  const rappel = useRef(onPageChange)

  useEffect(() => {
    rappel.current = onPageChange
  }, [onPageChange])

  useEffect(() => {
    const conteneur = hote.current
    if (!conteneur) return
    let fini = false
    let document: PDFDocumentProxy | null = null
    let flip: PageFlip | null = null
    let pages: PageDuLivre[] = []
    let minuterie: ReturnType<typeof setTimeout> | undefined
    const tache = ouvrirPdf(url)
    const reduit = mouvementReduit()

    tache.onProgress = ({ loaded, total: taille }: { loaded: number; total: number }) => {
      if (!fini && taille > 0) setProgression(Math.min(100, Math.round((loaded / taille) * 100)))
    }

    const rendre = async (index: number) => {
      const cible = pages[index]
      if (!cible || !flip || !document || cible.tache) return
      const largeur = Math.round(flip.getBoundsRect().pageWidth)
      if (largeur <= 0 || Math.abs(cible.largeur - largeur) < 8) return

      try {
        const pdfPage = await document.getPage(index + 1)
        if (fini) return
        cible.tache = rendrePage(pdfPage, cible.canevas, largeur)
        await cible.tache.promise
        cible.largeur = largeur
        cible.element.classList.add('page-pdf--rendue')
        pdfPage.cleanup()
      } catch (e) {
        if (!estAnnulation(e) && !fini) cible.element.classList.add('page-pdf--erreur')
      } finally {
        cible.tache = null
      }
    }

    /** Rend les pages proches de la page courante, la courante d'abord ; libère les autres. */
    const rendreAutour = async (courante: number) => {
      pages.forEach((cible, index) => {
        if (Math.abs(index - courante) > CONSERVEES && (cible.largeur > 0 || cible.tache)) {
          cible.tache?.cancel()
          viderCanevas(cible.canevas)
          cible.largeur = 0
          cible.element.classList.remove('page-pdf--rendue')
        }
      })
      const ordre = [courante, courante + 1]
      for (let ecart = 1; ecart <= Math.max(AVANT, APRES); ecart++) {
        if (ecart <= AVANT) ordre.push(courante - ecart)
        if (ecart + 1 <= APRES) ordre.push(courante + 1 + ecart)
      }
      for (const index of ordre) {
        if (fini) return
        if (index >= 0 && index < pages.length) await rendre(index)
      }
    }

    const ouvrir = async () => {
      try {
        document = await tache.promise
        if (fini) return
        const premiere = await document.getPage(1)
        const vue = premiere.getViewport({ scale: 1 })
        const rapport = vue.height / vue.width
        const nombre = document.numPages

        // Le livre : des pages créées hors de React (page-flip les déplace dans le DOM).
        const bloc = window.document.createElement('div')
        bloc.className = 'livre-pdf'
        conteneur.appendChild(bloc)
        pages = Array.from({ length: nombre }, (_, index) => {
          const element = window.document.createElement('div')
          element.className = 'page-pdf'
          element.dataset.density = 'soft'
          const repere = window.document.createElement('span')
          repere.className = 'page-pdf__repere'
          repere.textContent = String(index + 1)
          const canevas = window.document.createElement('canvas')
          canevas.setAttribute('aria-hidden', 'true')
          element.append(repere, canevas)
          bloc.appendChild(element)
          return { element, canevas, largeur: 0, tache: null }
        })

        // Hauteur disponible : le livre tient dans l'écran sans défilement.
        const hauteur = Math.max(320, conteneur.clientHeight - 8)
        const largeurMax = Math.max(220, Math.floor(hauteur / rapport))
        const depart = Math.min(Math.max(pageInitiale, 1), nombre) - 1

        flip = new PageFlip(bloc, {
          width: 560,
          height: Math.round(560 * rapport),
          size: 'stretch',
          minWidth: 220,
          maxWidth: largeurMax,
          minHeight: Math.round(220 * rapport),
          maxHeight: hauteur,
          autoSize: true,
          usePortrait: true,
          showCover: true,
          startPage: depart,
          drawShadow: !reduit,
          maxShadowOpacity: 0.45,
          flippingTime: reduit ? 1 : 750,
          showPageCorners: !reduit,
          mobileScrollSupport: false,
          swipeDistance: 30,
        })
        flip.loadFromHTML(pages.map((cible) => cible.element))
        livre.current = flip

        flip.on('flip', ({ data }) => {
          setPage(data + 1)
          rappel.current?.(data + 1, nombre, flip?.getOrientation() === 'landscape')
          void rendreAutour(data)
        })
        flip.on('changeOrientation', ({ data }) => {
          setDouble(data === 'landscape')
          void rendreAutour(flip?.getCurrentPageIndex() ?? 0)
        })

        setPdf(document)
        setTotal(nombre)
        setPage(depart + 1)
        setDouble(flip.getOrientation() === 'landscape')
        setEtat('pret')
        await rendreAutour(depart)
      } catch (e) {
        if (fini) return
        setErreur(messageErreurPdf(e))
        setEtat('erreur')
      }
    }

    // Après un redimensionnement, les pages visibles sont rendues à la nouvelle taille.
    const redimensionner = () => {
      clearTimeout(minuterie)
      minuterie = setTimeout(() => void rendreAutour(flip?.getCurrentPageIndex() ?? 0), 250)
    }
    window.addEventListener('resize', redimensionner)
    void ouvrir()

    return () => {
      fini = true
      clearTimeout(minuterie)
      window.removeEventListener('resize', redimensionner)
      pages.forEach((cible) => {
        cible.tache?.cancel()
        viderCanevas(cible.canevas)
      })
      flip?.destroy()
      livre.current = null
      setPdf(null)
      conteneur.replaceChildren()
      void tache.destroy()
    }
  }, [url, pageInitiale, essai])

  const aller = useCallback(
    (cible: number) => {
      const flip = livre.current
      if (!flip || total === 0) return
      const index = Math.min(Math.max(cible, 1), total) - 1
      const courante = flip.getCurrentPageIndex()
      // Un saut lointain n'anime pas des dizaines de pages.
      if (Math.abs(index - courante) > 2 || mouvementReduit()) flip.turnToPage(index)
      else flip.flip(index)
      if (Math.abs(index - courante) > 2 || mouvementReduit()) setPage(index + 1)
    },
    [total],
  )
  /** En vue agrandie : une page à la fois, le livre (caché) suit sans animation. */
  const allerZoome = useCallback(
    (cible: number) => {
      if (total === 0) return
      const numero = Math.min(Math.max(cible, 1), total)
      setPage(numero)
      livre.current?.turnToPage(numero - 1)
      rappel.current?.(numero, total, false)
    },
    [total],
  )
  const suivante = useCallback(
    () => (zoom > 1 ? allerZoome(page + 1) : livre.current?.flipNext()),
    [zoom, page, allerZoome],
  )
  const precedente = useCallback(
    () => (zoom > 1 ? allerZoome(page - 1) : livre.current?.flipPrev()),
    [zoom, page, allerZoome],
  )

  const changerZoom = useCallback((niveau: number) => {
    const valeur = Math.min(Math.max(niveau, NIVEAUX_ZOOM[0]!), NIVEAUX_ZOOM.at(-1)!)
    if (valeur > 1) {
      setLargeurPage(
        (actuelle) => actuelle || Math.round(livre.current?.getBoundsRect().pageWidth ?? 0),
      )
    } else {
      setLargeurPage(0)
    }
    setZoom(valeur)
  }, [])
  const zoomer = useCallback(
    (sens: 1 | -1) => {
      const index = NIVEAUX_ZOOM.indexOf(zoom)
      const suivant = NIVEAUX_ZOOM[Math.min(Math.max(index + sens, 0), NIVEAUX_ZOOM.length - 1)]
      if (suivant !== undefined) changerZoom(suivant)
    },
    [zoom, changerZoom],
  )

  // Flèches gauche et droite (hors champs de saisie), Début et Fin.
  useEffect(() => {
    if (etat !== 'pret') return
    const touche = (evenement: KeyboardEvent) => {
      const cible = evenement.target as HTMLElement | null
      if (cible?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (evenement.altKey || evenement.ctrlKey || evenement.metaKey) return
      const actions: Record<string, () => void> = {
        ArrowRight: suivante,
        ArrowLeft: precedente,
        PageDown: suivante,
        PageUp: precedente,
        Home: () => (zoom > 1 ? allerZoome(1) : aller(1)),
        End: () => (zoom > 1 ? allerZoome(total) : aller(total)),
        '+': () => zoomer(1),
        '=': () => zoomer(1),
        '-': () => zoomer(-1),
        '0': () => changerZoom(1),
      }
      const action = actions[evenement.key]
      if (action) {
        evenement.preventDefault()
        action()
      }
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [etat, suivante, precedente, aller, allerZoome, total, zoom, zoomer, changerZoom])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center"
        aria-busy={etat === 'chargement'}
      >
        <section
          ref={hote}
          aria-roledescription="livre"
          aria-label={total ? `Livre, page ${page} sur ${total}` : 'Livre'}
          className={`lecteur-pdf h-full w-full ${etat === 'pret' ? 'lecteur-pdf--pret' : ''} ${zoom > 1 ? 'invisible' : ''}`}
        />
        {etat === 'pret' && zoom > 1 && pdf && (
          <PageZoomee
            document={pdf}
            numero={page}
            largeur={Math.max(largeurPage, 280) * zoom}
            onZoom={zoomer}
          />
        )}
        {etat === 'chargement' && (
          <output className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <span className="lecteur-pdf__sablier" aria-hidden="true" />
            <span className="etiquette text-encre-douce">
              Ouverture du livre{progression !== null ? ` · ${progression} %` : '…'}
            </span>
          </output>
        )}
        {etat === 'erreur' && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="flex max-w-md flex-col items-start gap-4">
              <Alerte ton="erreur" titre="Lecture impossible">
                {erreur}
              </Alerte>
              <Bouton
                variante="secondaire"
                onClick={() => {
                  setEtat('chargement')
                  setProgression(null)
                  setEssai((n) => n + 1)
                }}
              >
                Réessayer
              </Bouton>
            </div>
          </div>
        )}
      </div>
      {etat === 'pret' && (
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <CommandesLecteur
            page={page}
            total={total}
            double={double && zoom === 1}
            onPrecedente={precedente}
            onSuivante={suivante}
            onAller={zoom > 1 ? allerZoome : aller}
          />
          <CommandesZoom zoom={zoom} onZoomer={zoomer} onReinitialiser={() => changerZoom(1)} />
        </div>
      )}
    </div>
  )
}
