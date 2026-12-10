import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type { Enveloppe, Objectif, PeriodeObjectif, Statistiques, TypeObjectif } from '@/types/api'

export interface DonneesObjectif {
  type: TypeObjectif
  periode: PeriodeObjectif
  valeur_cible: number
  date_fin?: string | null
  rappel_actif?: boolean
}

export type ModificationObjectif = Partial<
  Pick<Objectif, 'valeur_cible' | 'date_fin' | 'actif' | 'rappel_actif'>
>

/** Les progrès dépendent des séances, livres et mots : toujours relus à l'affichage. */
const FRAIS = { staleTime: 0 }

export function useObjectifs() {
  return useQuery({
    queryKey: ['objectifs'],
    queryFn: async () => (await http.get<Enveloppe<Objectif[]>>('/goals')).data.data,
    ...FRAIS,
  })
}

export function useObjectif(id: string) {
  return useQuery({
    queryKey: ['objectifs', id],
    queryFn: async () => (await http.get<Enveloppe<Objectif>>(`/goals/${id}`)).data.data,
    ...FRAIS,
  })
}

function useApresChangement() {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: ['objectifs'] })
    void queryClient.invalidateQueries({ queryKey: ['resume'] })
  }
}

export function useCreerObjectif() {
  const rafraichir = useApresChangement()

  return useMutation({
    meta: { succes: 'Objectif créé.' },
    mutationFn: async (donnees: DonneesObjectif) =>
      (await http.post<Enveloppe<Objectif>>('/goals', donnees)).data.data,
    onSuccess: rafraichir,
  })
}

export function useModifierObjectif() {
  const rafraichir = useApresChangement()

  return useMutation({
    meta: { succes: 'Objectif enregistré.' },
    mutationFn: async ({ id, ...donnees }: ModificationObjectif & { id: string }) =>
      (await http.patch<Enveloppe<Objectif>>(`/goals/${id}`, donnees)).data.data,
    onSuccess: rafraichir,
  })
}

export function useSupprimerObjectif() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Objectif supprimé.' },
    mutationFn: async (id: string) => {
      await http.delete(`/goals/${id}`)
    },
    onSuccess: (_reponse, id) => {
      queryClient.removeQueries({ queryKey: ['objectifs', id] })
      void queryClient.invalidateQueries({ queryKey: ['objectifs'] })
      void queryClient.invalidateQueries({ queryKey: ['resume'] })
    },
  })
}

export type VueStatistiques = 'semaine' | 'mois' | 'annee'

const ROUTES: Record<VueStatistiques, string> = {
  semaine: 'weekly',
  mois: 'monthly',
  annee: 'yearly',
}

export function useStatistiques(vue: VueStatistiques, date: string | null) {
  return useQuery({
    queryKey: ['statistiques', vue, date],
    queryFn: async () =>
      (
        await http.get<Enveloppe<Statistiques>>(`/statistics/${ROUTES[vue]}`, {
          params: date ? { date } : {},
        })
      ).data.data,
    placeholderData: (precedentes) => precedentes,
    ...FRAIS,
  })
}
