import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type { Carnet, Enveloppe } from '@/types/api'

export const cles = {
  tous: ['carnets'] as const,
  liste: (archives: boolean) => ['carnets', 'liste', archives] as const,
  carnet: (id: string) => ['carnets', 'carnet', id] as const,
  communaute: (slug: string) => ['carnets', 'communaute', slug] as const,
}

export function useMesCarnets(archives = false) {
  return useQuery({
    queryKey: cles.liste(archives),
    queryFn: async () =>
      (
        await http.get<Enveloppe<Carnet[]>>('/notebooks', {
          params: archives ? { archives: 1 } : {},
        })
      ).data.data,
  })
}

export function useCarnet(id: string) {
  return useQuery({
    queryKey: cles.carnet(id),
    queryFn: async () =>
      (await http.get<Enveloppe<Carnet>>(`/notebooks/${encodeURIComponent(id)}`)).data.data,
  })
}

export function useCarnetsCommunaute(slug: string) {
  return useQuery({
    queryKey: cles.communaute(slug),
    queryFn: async () =>
      (await http.get<Enveloppe<Carnet[]>>(`/communities/${encodeURIComponent(slug)}/notebooks`))
        .data.data,
  })
}

export interface DonneesCarnet {
  titre: string
  description: string | null
  couleur: string | null
  communaute_id: string | null
}

function useApresEcriture() {
  const queryClient = useQueryClient()

  return (carnet?: Carnet) => {
    if (carnet) queryClient.setQueryData(cles.carnet(carnet.id), carnet)
    void queryClient.invalidateQueries({ queryKey: ['carnets', 'liste'] })
    void queryClient.invalidateQueries({ queryKey: ['carnets', 'communaute'] })
  }
}

export function useCreerCarnet() {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Carnet créé.' },
    mutationFn: async (donnees: DonneesCarnet) =>
      (await http.post<Enveloppe<Carnet>>('/notebooks', donnees)).data.data,
    onSuccess: apres,
  })
}

export function useModifierCarnet(id: string) {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Carnet enregistré.' },
    mutationFn: async (donnees: Partial<DonneesCarnet>) =>
      (await http.patch<Enveloppe<Carnet>>(`/notebooks/${id}`, donnees)).data.data,
    onSuccess: apres,
  })
}

export function useArchiverCarnet(id: string) {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: (_d, archiver) => (archiver ? 'Carnet archivé.' : 'Carnet désarchivé.') },
    mutationFn: async (archiver: boolean) =>
      (await http.post<Enveloppe<Carnet>>(`/notebooks/${id}/${archiver ? 'archive' : 'unarchive'}`))
        .data.data,
    onSuccess: apres,
  })
}

export function useSupprimerCarnet(id: string) {
  const queryClient = useQueryClient()
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Carnet supprimé.' },
    mutationFn: async () => {
      await http.delete(`/notebooks/${id}`)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: cles.carnet(id) })
      apres()
    },
  })
}
