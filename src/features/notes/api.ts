import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type {
  CategorieNote,
  Citation,
  Enveloppe,
  Note,
  Pagination,
  TypeNote,
  VisibiliteNote,
} from '@/types/api'

export interface FiltresNotes {
  q?: string
  type?: TypeNote | ''
  categorie?: string
  livre?: string
  visibilite?: VisibiliteNote | ''
  page?: number
  per_page?: number
}

export const cles = {
  toutes: ['notes'] as const,
  notes: (filtres: FiltresNotes) => ['notes', 'liste', filtres] as const,
  note: (id: string) => ['notes', 'note', id] as const,
  citations: (filtres: FiltresNotes) => ['notes', 'citations', filtres] as const,
  citation: (id: string) => ['notes', 'citation', id] as const,
  categories: ['notes', 'categories'] as const,
  communaute: (slug: string, nature: 'notes' | 'citations') =>
    ['notes', 'communaute', slug, nature] as const,
}

function parametres(filtres: FiltresNotes) {
  return Object.fromEntries(
    Object.entries(filtres).filter(([, valeur]) => valeur !== '' && valeur !== undefined),
  )
}

export function useNotes(filtres: FiltresNotes = {}) {
  return useQuery({
    queryKey: cles.notes(filtres),
    queryFn: async () =>
      (await http.get<Pagination<Note>>('/reading-notes', { params: parametres(filtres) })).data,
    placeholderData: keepPreviousData,
  })
}

export function useCitations(filtres: FiltresNotes = {}) {
  return useQuery({
    queryKey: cles.citations(filtres),
    queryFn: async () =>
      (await http.get<Pagination<Citation>>('/quotes', { params: parametres(filtres) })).data,
    placeholderData: keepPreviousData,
  })
}

export function useNote(id: string) {
  return useQuery({
    queryKey: cles.note(id),
    queryFn: async () =>
      (await http.get<Enveloppe<Note>>(`/reading-notes/${encodeURIComponent(id)}`)).data.data,
  })
}

export function useCitation(id: string) {
  return useQuery({
    queryKey: cles.citation(id),
    queryFn: async () =>
      (await http.get<Enveloppe<Citation>>(`/quotes/${encodeURIComponent(id)}`)).data.data,
  })
}

/** Notes et citations partagées avec une communauté (onglet de l'espace). */
export function useContenusCommunaute(slug: string) {
  const notes = useQuery({
    queryKey: cles.communaute(slug, 'notes'),
    queryFn: async () =>
      (await http.get<Pagination<Note>>(`/communities/${encodeURIComponent(slug)}/notes`)).data,
  })
  const citations = useQuery({
    queryKey: cles.communaute(slug, 'citations'),
    queryFn: async () =>
      (await http.get<Pagination<Citation>>(`/communities/${encodeURIComponent(slug)}/quotes`))
        .data,
  })

  return { notes, citations }
}

interface Partage {
  visibilite?: VisibiliteNote
  communaute_id?: string | null
}

export interface DonneesNote extends Partage {
  livre_id?: string
  seance_lecture_id?: string | null
  categorie_note_id?: string | null
  type: TypeNote
  titre: string | null
  contenu: string
  page: number | null
}

export interface DonneesCitation extends Partage {
  livre_id?: string
  seance_lecture_id?: string | null
  texte: string
  /** Vide : les auteurs du livre. */
  attribution: string | null
  page: number | null
  commentaire: string | null
}

/** Une écriture rafraîchit les listes, les compteurs du livre et l'écran « Aujourd'hui ». */
function useApresEcriture() {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: cles.toutes })
    void queryClient.invalidateQueries({ queryKey: ['bibliotheque', 'entree'] })
    void queryClient.invalidateQueries({ queryKey: ['resume'] })
  }
}

function useEcriture<TDonnees, TResultat>(
  ecrire: (donnees: TDonnees) => Promise<TResultat>,
  succes?: string,
) {
  const apres = useApresEcriture()

  return useMutation({ mutationFn: ecrire, onSuccess: apres, meta: { succes } })
}

export const useCreerNote = () =>
  useEcriture(
    async (donnees: DonneesNote) =>
      (await http.post<Enveloppe<Note>>('/reading-notes', donnees)).data.data,
    'Note enregistrée.',
  )

export const useModifierNote = (id: string) =>
  useEcriture(
    async (donnees: Partial<DonneesNote>) =>
      (await http.patch<Enveloppe<Note>>(`/reading-notes/${id}`, donnees)).data.data,
    'Note enregistrée.',
  )

export const useSupprimerNote = (id: string) =>
  useEcriture(async () => {
    await http.delete(`/reading-notes/${id}`)
  }, 'Note supprimée.')

export const useCreerCitation = () =>
  useEcriture(
    async (donnees: DonneesCitation) =>
      (await http.post<Enveloppe<Citation>>('/quotes', donnees)).data.data,
    'Citation enregistrée.',
  )

export const useModifierCitation = (id: string) =>
  useEcriture(
    async (donnees: Partial<DonneesCitation>) =>
      (await http.patch<Enveloppe<Citation>>(`/quotes/${id}`, donnees)).data.data,
    'Citation enregistrée.',
  )

export const useSupprimerCitation = (id: string) =>
  useEcriture(async () => {
    await http.delete(`/quotes/${id}`)
  }, 'Citation supprimée.')

export function useCategoriesNotes() {
  return useQuery({
    queryKey: cles.categories,
    queryFn: async () => (await http.get<Enveloppe<CategorieNote[]>>('/note-categories')).data.data,
  })
}

export const useCreerCategorie = () =>
  useEcriture(
    async (donnees: { nom: string; couleur?: string | null }) =>
      (await http.post<Enveloppe<CategorieNote>>('/note-categories', donnees)).data.data,
    'Classement créé.',
  )

export const useModifierCategorie = () =>
  useEcriture(
    async ({ id, ...donnees }: { id: string; nom: string }) =>
      (await http.patch<Enveloppe<CategorieNote>>(`/note-categories/${id}`, donnees)).data.data,
    'Classement renommé.',
  )

export const useSupprimerCategorie = () =>
  useEcriture(async (id: string) => {
    await http.delete(`/note-categories/${id}`)
  }, 'Classement supprimé.')
