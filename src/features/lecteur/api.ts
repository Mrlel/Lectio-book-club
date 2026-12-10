import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AxiosProgressEvent } from 'axios'
import { http } from '@/lib/http'
import type { EntreeBibliotheque, Enveloppe, FichierLivre, Livre } from '@/types/api'

/** Adresse du PDF d'un livre (servi au seul propriétaire, par plages). */
export const urlFichier = (entreeId: string, telecharger = false) =>
  `/api/v1/my-library/${encodeURIComponent(entreeId)}/file${telecharger ? '?telecharger=1' : ''}`

function useRafraichirEntree(entreeId: string) {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: ['bibliotheque', 'entree', entreeId] })
    void queryClient.invalidateQueries({ queryKey: ['bibliotheque', 'liste'] })
    void queryClient.invalidateQueries({ queryKey: ['resume'] })
  }
}

/** Doit rester égal à LECTIO_FICHIER_TAILLE_MAX_KO côté serveur. */
export const TAILLE_MAX_PDF_MO = 150
export const TAILLE_MAX_PDF = TAILLE_MAX_PDF_MO * 1024 * 1024

/** Contrôle côté navigateur (le serveur vérifie aussi le contenu du fichier). */
export function verifierPdf(fichier: File): string | null {
  if (fichier.type !== 'application/pdf' && !fichier.name.toLowerCase().endsWith('.pdf')) {
    return 'Choisissez un fichier PDF.'
  }
  if (fichier.size > TAILLE_MAX_PDF) return `Le fichier dépasse ${TAILLE_MAX_PDF_MO} Mo.`

  return null
}

/**
 * Nombre de pages d'un PDF choisi, ou null s'il ne peut pas être lu
 * (protégé, endommagé…). PDF.js n'est chargé qu'à ce moment-là.
 */
export async function compterPagesPdf(fichier: File): Promise<number | null> {
  try {
    const { nombrePagesPdf } = await import('./pdf')
    const pages = await nombrePagesPdf(fichier)

    return pages >= 1 && pages <= 20000 ? pages : null
  } catch {
    return null
  }
}

type CibleDepot = Pick<EntreeBibliotheque, 'id' | 'peut_modifier_fiche'> & {
  livre: Pick<Livre, 'id' | 'couverture_url' | 'nombre_pages'>
}

/**
 * Dépôt du PDF d'un livre, avec la progression de l'envoi (0 à 100). Si le
 * lecteur peut modifier la fiche, ce qui lui manque vient du PDF (lu dans le
 * navigateur) : la première page devient la couverture, et le nombre de
 * pages du fichier celui du livre, pour suivre la progression.
 */
export async function deposerPdf(
  entree: CibleDepot,
  fichier: File,
  onProgression?: (pourcentage: number) => void,
): Promise<FichierLivre> {
  const corps = new FormData()
  corps.append('fichier', fichier)
  const resultat = (
    await http.post<Enveloppe<FichierLivre>>(`/my-library/${entree.id}/file`, corps, {
      onUploadProgress: (evenement: AxiosProgressEvent) => {
        if (evenement.total) onProgression?.(Math.round((evenement.loaded / evenement.total) * 100))
      },
    })
  ).data.data

  if (!entree.livre.couverture_url && entree.peut_modifier_fiche) {
    // Facultatif : un PDF dont la première page ne se rend pas garde sa fiche sans image.
    try {
      const { couvertureDepuisPdf } = await import('./pdf')
      const image = new FormData()
      image.append('couverture', await couvertureDepuisPdf(fichier))
      await http.post(`/books/${entree.livre.id}/cover`, image)
    } catch {
      /* couverture facultative */
    }
  }

  if (!entree.livre.nombre_pages && entree.peut_modifier_fiche) {
    const pages = await compterPagesPdf(fichier)
    if (pages) {
      // Facultatif aussi : la fiche reste modifiable à la main.
      await http.patch(`/books/${entree.livre.id}`, { nombre_pages: pages }).catch(() => undefined)
    }
  }

  return resultat
}

export function useDeposerPdf(entree: CibleDepot) {
  const rafraichir = useRafraichirEntree(entree.id)

  return useMutation({
    meta: { succes: 'Fichier PDF ajouté.' },
    mutationFn: ({
      fichier,
      onProgression,
    }: {
      fichier: File
      onProgression?: (pourcentage: number) => void
    }) => deposerPdf(entree, fichier, onProgression),
    onSuccess: rafraichir,
  })
}

export function useRetirerFichier(entreeId: string) {
  const rafraichir = useRafraichirEntree(entreeId)

  return useMutation({
    meta: { succes: 'Fichier PDF retiré.' },
    mutationFn: async () => {
      await http.delete(`/my-library/${entreeId}/file`)
    },
    onSuccess: rafraichir,
  })
}

/** Mémorise la page lue (sans rafraîchir la fiche : la lecture continue). */
export async function memoriserPage(entreeId: string, page: number) {
  await http.put(`/my-library/${entreeId}/file/position`, { page })
}
