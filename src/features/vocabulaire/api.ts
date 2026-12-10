import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type {
  Enveloppe,
  Exercice,
  HistoriqueVocabulaire,
  MotVocabulaire,
  NatureGrammaticale,
  PageVocabulaire,
  ResultatRevision,
  StatutMot,
  TypeExercice,
} from '@/types/api'

export interface FiltresVocabulaire {
  q?: string
  statut?: StatutMot | ''
  lettre?: string
  livre?: string
  seance?: string
  a_revoir?: boolean
  tri?: 'alpha' | 'recent' | 'revision'
  page?: number
  per_page?: number
}

export type ModeRevision = TypeExercice | 'melange'

export const cles = {
  tout: ['vocabulaire'] as const,
  liste: (filtres: FiltresVocabulaire) => ['vocabulaire', 'liste', filtres] as const,
  mot: (id: string) => ['vocabulaire', 'mot', id] as const,
  historique: (page: number) => ['vocabulaire', 'historique', page] as const,
  exercices: (mode: ModeRevision, limite: number) => ['revision', mode, limite] as const,
}

function parametres(filtres: FiltresVocabulaire) {
  return Object.fromEntries(
    Object.entries(filtres)
      .filter(([, valeur]) => valeur !== '' && valeur !== undefined && valeur !== false)
      .map(([cle, valeur]) => [cle, valeur === true ? 1 : valeur]),
  )
}

export function useVocabulaire(filtres: FiltresVocabulaire = {}) {
  return useQuery({
    queryKey: cles.liste(filtres),
    queryFn: async () =>
      (await http.get<PageVocabulaire>('/vocabulary', { params: parametres(filtres) })).data,
    placeholderData: keepPreviousData,
  })
}

export function useMot(id: string) {
  return useQuery({
    queryKey: cles.mot(id),
    queryFn: async () =>
      (await http.get<Enveloppe<MotVocabulaire>>(`/vocabulary/${encodeURIComponent(id)}`)).data
        .data,
  })
}

export interface DonneesMot {
  mot: string
  nature_grammaticale: NatureGrammaticale
  definition: string
  exemple: string | null
  synonymes: string[]
  antonymes: string[]
  livre_id: string | null
  page: number | null
  seance_ids: string[]
}

/** Toute écriture rafraîchit la liste, les compteurs et l'écran « Aujourd'hui ». */
function useApresEcriture() {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: cles.tout })
    void queryClient.invalidateQueries({ queryKey: ['resume'] })
  }
}

export function useCreerMot() {
  const apres = useApresEcriture()

  return useMutation({
    mutationFn: async (donnees: DonneesMot) =>
      (await http.post<Enveloppe<MotVocabulaire>>('/vocabulary', donnees)).data.data,
    onSuccess: apres,
  })
}

export function useModifierMot(id: string) {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Mot enregistré.' },
    mutationFn: async (donnees: Partial<DonneesMot>) =>
      (await http.patch<Enveloppe<MotVocabulaire>>(`/vocabulary/${id}`, donnees)).data.data,
    onSuccess: apres,
  })
}

export function useSupprimerMot(id: string) {
  const apres = useApresEcriture()

  return useMutation({
    meta: { succes: 'Mot supprimé.' },
    mutationFn: async () => {
      await http.delete(`/vocabulary/${id}`)
    },
    onSuccess: apres,
  })
}

/**
 * Série d'exercices sur les mots à revoir. La série reste figée pendant
 * qu'on y répond (pas de rechargement automatique) ; `refetch` en prépare
 * une nouvelle.
 */
export function useExercices(mode: ModeRevision, limite = 10) {
  return useQuery({
    queryKey: cles.exercices(mode, limite),
    queryFn: async () =>
      (
        await http.get<{ data: Exercice[]; meta: { a_revoir: number } }>(
          '/vocabulary/review/next',
          {
            params: { type: mode, limite },
          },
        )
      ).data,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
}

export interface Reponse {
  mot_vocabulaire_id: string
  type_exercice: TypeExercice
  qualite?: number
  reponse?: string
}

export function useReviser() {
  const apres = useApresEcriture()

  return useMutation({
    mutationFn: async (reponse: Reponse) =>
      (await http.post<Enveloppe<ResultatRevision>>('/vocabulary/review', reponse)).data.data,
    onSuccess: apres,
  })
}

export function useHistorique(page = 1) {
  return useQuery({
    queryKey: cles.historique(page),
    queryFn: async () =>
      (await http.get<HistoriqueVocabulaire>('/vocabulary/history', { params: { page } })).data,
    placeholderData: keepPreviousData,
  })
}
