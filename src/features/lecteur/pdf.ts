import { getDocument, GlobalWorkerOptions, RenderingCancelledException } from 'pdfjs-dist'
import type { PDFDocumentLoadingTask, PDFPageProxy, RenderTask } from 'pdfjs-dist'
import urlTravailleur from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

/*
 * PDF.js est chargé uniquement par le lecteur (import différé de la route).
 * Le décodage se fait dans un worker ; aucun script contenu dans le PDF
 * n'est exécuté (pas de couche de scripts ni de formulaires XFA).
 */
GlobalWorkerOptions.workerSrc = urlTravailleur

const OPTIONS = {
  enableXfa: false,
  // Chargement progressif : seules les parties nécessaires sont demandées
  // (requêtes par plages), ce qui ménage la mémoire sur les gros fichiers.
  disableAutoFetch: true,
  stopAtErrors: false,
  // Ressources complémentaires (voir ressourcesPdfjs.ts) ; le moteur de scripts n'est pas publié.
  cMapUrl: '/pdfjs/cmaps/',
  standardFontDataUrl: '/pdfjs/standard_fonts/',
  wasmUrl: '/pdfjs/wasm/',
  iccUrl: '/pdfjs/iccs/',
} as const

/** Ouvre le PDF d'un livre (session Sanctum : cookies de même origine). */
export function ouvrirPdf(url: string): PDFDocumentLoadingTask {
  return getDocument({
    url,
    withCredentials: true,
    httpHeaders: { 'X-Requested-With': 'XMLHttpRequest' },
    ...OPTIONS,
  })
}

/** Pixels maximum d'un canevas (limite des navigateurs mobiles, mémoire). */
const PIXELS_MAX = 4096 * 4096

/**
 * Rend une page dans un canevas à la largeur affichée, multipliée par la
 * densité de l'écran (plafonnée à 2) : net sans gaspiller de mémoire.
 */
export function rendrePage(
  page: PDFPageProxy,
  canevas: HTMLCanvasElement,
  largeurCss: number,
): RenderTask {
  const base = page.getViewport({ scale: 1 })
  const densite = Math.min(window.devicePixelRatio || 1, 2)
  let echelle = (largeurCss * densite) / base.width
  if (base.width * base.height * echelle * echelle > PIXELS_MAX) {
    echelle = Math.sqrt(PIXELS_MAX / (base.width * base.height))
  }
  const vue = page.getViewport({ scale: echelle })
  canevas.width = Math.floor(vue.width)
  canevas.height = Math.floor(vue.height)

  return page.render({ canvas: canevas, viewport: vue, background: '#ffffff' })
}

export const estAnnulation = (erreur: unknown) => erreur instanceof RenderingCancelledException

/** Libère la mémoire d'un canevas (les navigateurs gardent sinon le bitmap). */
export function viderCanevas(canevas: HTMLCanvasElement) {
  canevas.width = 0
  canevas.height = 0
}

/**
 * Première page d'un PDF en image JPEG : la couverture d'un livre ajouté
 * avec son fichier. Rendu à 600 px de large, comme les couvertures du serveur.
 */
export async function couvertureDepuisPdf(fichier: Blob): Promise<File> {
  // Adresse locale plutôt qu'un ArrayBuffer : PDF.js lit le fichier en flux
  // dans son worker, sans copie complète dans la page (PDF jusqu'à 150 Mo).
  const adresse = URL.createObjectURL(fichier)
  const tache = getDocument({ url: adresse, ...OPTIONS })
  try {
    const document = await tache.promise
    const page = await document.getPage(1)
    const canevas = window.document.createElement('canvas')
    const base = page.getViewport({ scale: 1 })
    const vue = page.getViewport({ scale: 600 / base.width })
    canevas.width = Math.floor(vue.width)
    canevas.height = Math.floor(vue.height)
    await page.render({ canvas: canevas, viewport: vue, background: '#ffffff' }).promise
    const image = await new Promise<Blob>((resoudre, rejeter) =>
      canevas.toBlob(
        (blob) => (blob ? resoudre(blob) : rejeter(new Error('Rendu impossible'))),
        'image/jpeg',
        0.88,
      ),
    )
    viderCanevas(canevas)

    return new File([image], 'couverture.jpg', { type: 'image/jpeg' })
  } finally {
    await tache.destroy()
    URL.revokeObjectURL(adresse)
  }
}

/** Nombre de pages d'un PDF, lu dans le navigateur (seule la structure est décodée). */
export async function nombrePagesPdf(fichier: Blob): Promise<number> {
  const adresse = URL.createObjectURL(fichier)
  const tache = getDocument({ url: adresse, ...OPTIONS })
  try {
    return (await tache.promise).numPages
  } finally {
    await tache.destroy()
    URL.revokeObjectURL(adresse)
  }
}

/** Message lisible pour une erreur d'ouverture. */
export function messageErreurPdf(erreur: unknown): string {
  const nom = erreur instanceof Error ? erreur.name : ''
  const statut = (erreur as { status?: number } | null)?.status

  if (nom === 'PasswordException')
    return 'Ce PDF est protégé par un mot de passe : Lectorum ne peut pas l’ouvrir.'
  if (nom === 'InvalidPDFException') return 'Ce fichier est endommagé ou n’est pas un PDF valide.'
  if (statut === 404) return 'Le fichier de ce livre est introuvable : il a peut-être été retiré.'
  if (statut === 401 || statut === 419)
    return 'Votre session a expiré : reconnectez-vous pour lire ce livre.'

  return 'Le livre n’a pas pu être ouvert. Vérifiez votre connexion puis réessayez.'
}
