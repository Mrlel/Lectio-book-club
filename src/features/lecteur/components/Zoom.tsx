import { Minus, Plus } from 'lucide-react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { useEffect, useRef, useState } from 'react'
import { estAnnulation, rendrePage, viderCanevas } from '../pdf'
import { NIVEAUX_ZOOM } from '../zoom'

const CLASSE_BOUTON =
  'flex size-11 items-center justify-center rounded-controle border border-ligne-forte text-encre transition-colors hover:bg-encre hover:text-white disabled:border-ligne disabled:text-ligne disabled:hover:bg-transparent'

/** Zoom − / + et niveau courant (un clic sur le niveau revient à 100 %). */
export function CommandesZoom({
  zoom,
  onZoomer,
  onReinitialiser,
}: {
  zoom: number
  onZoomer: (sens: 1 | -1) => void
  onReinitialiser: () => void
}) {
  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">Zoom du texte</legend>
      <button
        type="button"
        onClick={() => onZoomer(-1)}
        disabled={zoom <= NIVEAUX_ZOOM[0]!}
        aria-label="Réduire le texte"
        title="Réduire (touche −)"
        className={CLASSE_BOUTON}
      >
        <Minus aria-hidden="true" className="size-4.5" />
      </button>
      <button
        type="button"
        onClick={onReinitialiser}
        disabled={zoom === 1}
        title="Revenir au livre entier (touche 0)"
        aria-label={`Zoom ${Math.round(zoom * 100)} %, revenir à 100 %`}
        className="min-h-11 w-16 font-mono text-[13px] tracking-[0.04em] text-encre disabled:text-encre-douce"
      >
        {Math.round(zoom * 100)} %
      </button>
      <button
        type="button"
        onClick={() => onZoomer(1)}
        disabled={zoom >= NIVEAUX_ZOOM.at(-1)!}
        aria-label="Agrandir le texte"
        title="Agrandir (touche +)"
        className={CLASSE_BOUTON}
      >
        <Plus aria-hidden="true" className="size-4.5" />
      </button>
    </fieldset>
  )
}

/**
 * Page courante agrandie, rendue à la résolution du zoom (net, pas une image
 * étirée) dans une zone qui défile ; le pincement à deux doigts reste permis.
 * Ctrl + molette change le niveau de zoom.
 */
export function PageZoomee({
  document,
  numero,
  largeur,
  onZoom,
}: {
  document: PDFDocumentProxy
  numero: number
  largeur: number
  onZoom: (sens: 1 | -1) => void
}) {
  const zone = useRef<HTMLDivElement>(null)
  const canevas = useRef<HTMLCanvasElement>(null)
  const [prete, setPrete] = useState(false)

  useEffect(() => {
    const cible = canevas.current
    if (!cible) return
    let tache: RenderTask | null = null
    let annule = false
    setPrete(false)

    void (async () => {
      try {
        const page = await document.getPage(numero)
        if (annule) return
        tache = rendrePage(page, cible, largeur)
        await tache.promise
        if (!annule) setPrete(true)
        page.cleanup()
      } catch (erreur) {
        if (!estAnnulation(erreur)) setPrete(true)
      }
    })()

    return () => {
      annule = true
      tache?.cancel()
    }
  }, [document, numero, largeur])

  // Nouvelle page : on repart du haut.
  useEffect(() => {
    if (zone.current) zone.current.scrollTop = 0
  }, [numero])

  useEffect(() => {
    const element = zone.current
    const cible = canevas.current
    if (!element) return
    const molette = (evenement: WheelEvent) => {
      if (!evenement.ctrlKey) return
      evenement.preventDefault()
      onZoom(evenement.deltaY < 0 ? 1 : -1)
    }
    element.addEventListener('wheel', molette, { passive: false })

    return () => {
      element.removeEventListener('wheel', molette)
      if (cible) viderCanevas(cible)
    }
  }, [onZoom])

  return (
    <div
      ref={zone}
      tabIndex={-1}
      aria-label={`Page ${numero} agrandie`}
      className="absolute inset-0 [touch-action:pan-x_pan-y_pinch-zoom] overflow-auto overscroll-contain"
    >
      <div className="flex min-h-full min-w-max items-start justify-center p-3 sm:p-6">
        <canvas
          ref={canevas}
          aria-hidden="true"
          style={{ width: largeur }}
          className={`block bg-white shadow-[0_2px_10px_-4px_rgb(15_15_16/0.35)] transition-opacity duration-200 ${prete ? 'opacity-100' : 'opacity-40'}`}
        />
      </div>
    </div>
  )
}
