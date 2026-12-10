import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type { ChoixLivre, Enveloppe, Pagination, Seance } from '@/types/api'

export const cles = {
  toutes: ['seances'] as const,
  carnet: (id: string) => ['seances', 'carnet', id] as const,
  livre: (entreeId: string) => ['seances', 'livre', entreeId] as const,
  seance: (id: string) => ['seances', 'seance', id] as const,
  choixLivres: ['bibliotheque', 'choix'] as const,
}

function useListe(cle: readonly unknown[], url: string) {
  return useInfiniteQuery({
    queryKey: cle,
    queryFn: async ({ pageParam }) =>
      (await http.get<Pagination<Seance>>(url, { params: { page: pageParam } })).data,
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}

/** Séances d'un carnet, les plus récentes d'abord, par pages de 20. */
export function useSeancesCarnet(carnetId: string) {
  return useListe(cles.carnet(carnetId), `/notebooks/${encodeURIComponent(carnetId)}/sessions`)
}

/** Séances d'un livre de ma bibliothèque, tous carnets confondus. */
export function useSeancesLivre(entreeId: string) {
  return useListe(cles.livre(entreeId), `/my-library/${encodeURIComponent(entreeId)}/sessions`)
}

export function useSeance(id: string) {
  return useQuery({
    queryKey: cles.seance(id),
    queryFn: async () =>
      (await http.get<Enveloppe<Seance>>(`/reading-sessions/${encodeURIComponent(id)}`)).data.data,
  })
}

/** Mes livres pour la liste de choix d'une séance (ceux en cours d'abord). */
export function useChoixLivres() {
  return useQuery({
    queryKey: cles.choixLivres,
    queryFn: async () => (await http.get<Enveloppe<ChoixLivre[]>>('/my-library/choices')).data.data,
  })
}

export interface DonneesSeance {
  livre_bibliotheque_id: string
  carnet_lecture_id?: string
  date_lecture: string
  heure_debut: string | null
  heure_fin: string | null
  page_debut: number | null
  page_fin: number | null
  /** null : déduit des pages de début et de fin. */
  pages_lues: number | null
  /** null : déduite des heures de début et de fin. */
  duree_minutes: number | null
  resume: string | null
  ressenti: string | null
  notes_complementaires: string | null
  livre_termine: boolean
}

/** Une séance modifie aussi le suivi du livre et les totaux du carnet. */
function useApresEcriture() {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: cles.toutes })
    void queryClient.invalidateQueries({ queryKey: ['carnets'] })
    void queryClient.invalidateQueries({ queryKey: ['bibliotheque'] })
    void queryClient.invalidateQueries({ queryKey: ['resume'] })
    void queryClient.invalidateQueries({ queryKey: ['objectifs'] })
  }
}

export function useCreerSeance() {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Séance enregistrée.' },
    mutationFn: async ({ carnetId, donnees }: { carnetId: string; donnees: DonneesSeance }) =>
      (
        await http.post<Enveloppe<Seance>>(
          `/notebooks/${encodeURIComponent(carnetId)}/sessions`,
          donnees,
        )
      ).data.data,
    onSuccess: apres,
  })
}

export function useModifierSeance(id: string) {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Séance enregistrée.' },
    mutationFn: async (donnees: DonneesSeance) =>
      (await http.patch<Enveloppe<Seance>>(`/reading-sessions/${id}`, donnees)).data.data,
    onSuccess: apres,
  })
}

export function useSupprimerSeance(id: string) {
  const queryClient = useQueryClient()
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Séance supprimée.' },
    mutationFn: async () => {
      await http.delete(`/reading-sessions/${id}`)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: cles.seance(id) })
      apres()
    },
  })
}
