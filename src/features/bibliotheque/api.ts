import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type {
  AuteurResume,
  EntreeBibliotheque,
  Enveloppe,
  FiltresDisponibles,
  FormatLivre,
  Livre,
  PageBibliotheque,
  Pagination,
  Referentiel,
  ResultatIsbn,
  RoleAuteur,
  StatutLecture,
  TriBibliotheque,
} from '@/types/api'

export interface FiltresBibliotheque {
  q?: string
  statut?: StatutLecture | ''
  auteur?: string
  genre?: string
  tri?: TriBibliotheque
  page?: number
}

/** Clés de cache, hiérarchiques : invalider ['bibliotheque'] rafraîchit tout. */
export const cles = {
  toute: ['bibliotheque'] as const,
  liste: (filtres: FiltresBibliotheque) => ['bibliotheque', 'liste', filtres] as const,
  filtres: ['bibliotheque', 'filtres'] as const,
  entree: (id: string) => ['bibliotheque', 'entree', id] as const,
  catalogue: (q: string) => ['catalogue', 'recherche', q] as const,
  auteurs: (q: string) => ['catalogue', 'auteurs', q] as const,
  categories: ['referentiels', 'categories'] as const,
  genres: ['referentiels', 'genres'] as const,
}

/** Paramètres de requête sans les valeurs vides. */
function parametres(filtres: FiltresBibliotheque) {
  return Object.fromEntries(
    Object.entries(filtres).filter(([, valeur]) => valeur !== '' && valeur !== undefined),
  )
}

export function useBibliotheque(filtres: FiltresBibliotheque) {
  return useQuery({
    queryKey: cles.liste(filtres),
    queryFn: async () =>
      (await http.get<PageBibliotheque>('/my-library', { params: parametres(filtres) })).data,
    placeholderData: keepPreviousData,
  })
}

export function useFiltresDisponibles() {
  return useQuery({
    queryKey: cles.filtres,
    queryFn: async () =>
      (await http.get<Enveloppe<FiltresDisponibles>>('/my-library/filters')).data.data,
  })
}

const requeteEntree = (id: string) => ({
  queryKey: cles.entree(id),
  queryFn: async () =>
    (await http.get<Enveloppe<EntreeBibliotheque>>(`/my-library/${encodeURIComponent(id)}`)).data
      .data,
})

export function useEntree(id: string) {
  return useQuery(requeteEntree(id))
}

/**
 * Précharge la fiche d'un livre (survol ou focus de sa carte) : elle s'ouvre
 * sans attendre. Sans effet si elle est déjà en cache et récente.
 */
export function usePrechargerEntree() {
  const queryClient = useQueryClient()

  return (id: string) => void queryClient.prefetchQuery({ ...requeteEntree(id), staleTime: 30_000 })
}

export function useRechercheCatalogue(q: string) {
  return useQuery({
    queryKey: cles.catalogue(q),
    enabled: q.trim().length >= 2,
    queryFn: async () => (await http.get<Pagination<Livre>>('/books', { params: { q } })).data.data,
  })
}

export function useSuggestionsAuteurs(q: string) {
  return useQuery({
    queryKey: cles.auteurs(q),
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
    queryFn: async () =>
      (await http.get<Enveloppe<AuteurResume[]>>('/authors', { params: { q } })).data.data,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: cles.categories,
    staleTime: Infinity,
    queryFn: async () => (await http.get<Enveloppe<Referentiel[]>>('/categories')).data.data,
  })
}

export function useGenres() {
  return useQuery({
    queryKey: cles.genres,
    staleTime: Infinity,
    queryFn: async () => (await http.get<Enveloppe<Referentiel[]>>('/genres')).data.data,
  })
}

export async function rechercherIsbn(isbn: string): Promise<ResultatIsbn> {
  return (await http.get<Enveloppe<ResultatIsbn>>('/books/isbn-lookup', { params: { isbn } })).data
    .data
}

/** Fiche bibliographique telle qu'envoyée à l'API. */
export interface DonneesFiche {
  titre: string
  sous_titre: string | null
  description: string | null
  isbn: string | null
  editeur: string | null
  annee_publication: number | null
  langue: string | null
  nombre_pages: number | null
  categorie_id: number | null
  genres: number[]
  auteurs: { nom: string; role: RoleAuteur }[]
}

export interface DonneesSuivi {
  statut: StatutLecture
  format: FormatLivre
  page_actuelle?: number
  commence_le?: string | null
  termine_le?: string | null
  appreciation?: number | null
}

export type DonneesAjout = DonneesSuivi & ({ livre_id: string } | { livre: DonneesFiche })

/** Après toute écriture : listes, filtres et recherche du catalogue à rafraîchir. */
function useRafraichir() {
  const queryClient = useQueryClient()

  return (entree?: EntreeBibliotheque) => {
    if (entree) queryClient.setQueryData(cles.entree(entree.id), entree)
    void queryClient.invalidateQueries({ queryKey: ['bibliotheque', 'liste'] })
    void queryClient.invalidateQueries({ queryKey: cles.filtres })
    void queryClient.invalidateQueries({ queryKey: ['catalogue'] })
    // Livres lus, en cours, objectifs : le tableau de bord en dépend.
    void queryClient.invalidateQueries({ queryKey: ['resume'] })
    void queryClient.invalidateQueries({ queryKey: ['objectifs'] })
  }
}

export function useAjouterLivre() {
  const rafraichir = useRafraichir()

  return useMutation({
    meta: { succes: 'Livre ajouté à votre bibliothèque.' },
    mutationFn: async (donnees: DonneesAjout) =>
      (await http.post<Enveloppe<EntreeBibliotheque>>('/my-library', donnees)).data.data,
    onSuccess: rafraichir,
  })
}

export function useModifierSuivi(id: string) {
  const rafraichir = useRafraichir()

  return useMutation({
    mutationFn: async (donnees: Partial<DonneesSuivi>) =>
      (await http.patch<Enveloppe<EntreeBibliotheque>>(`/my-library/${id}`, donnees)).data.data,
    onSuccess: rafraichir,
  })
}

export function useRetirerLivre(id: string) {
  const queryClient = useQueryClient()
  const rafraichir = useRafraichir()

  return useMutation({
    meta: { succes: 'Livre retiré de votre bibliothèque.' },
    mutationFn: async () => {
      await http.delete(`/my-library/${id}`)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: cles.entree(id) })
      rafraichir()
    },
  })
}

/** Modifie la fiche globale, puis recharge mon entrée qui l'affiche. */
export function useModifierFiche(entreeId: string, livreId: string) {
  const queryClient = useQueryClient()
  const rafraichir = useRafraichir()

  return useMutation({
    meta: { succes: 'Fiche du livre enregistrée.' },
    mutationFn: async (donnees: Partial<DonneesFiche>) =>
      (await http.patch<Enveloppe<Livre>>(`/books/${livreId}`, donnees)).data.data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cles.entree(entreeId) })
      rafraichir()
    },
  })
}

export function useCouverture(entreeId: string, livreId: string) {
  const queryClient = useQueryClient()
  const rafraichir = useRafraichir()
  const apres = () => {
    void queryClient.invalidateQueries({ queryKey: cles.entree(entreeId) })
    rafraichir()
  }

  const envoyer = useMutation({
    mutationFn: async (fichier: File) => {
      const corps = new FormData()
      corps.append('couverture', fichier)

      return (await http.post<Enveloppe<Livre>>(`/books/${livreId}/cover`, corps)).data.data
    },
    onSuccess: apres,
  })

  const retirer = useMutation({
    mutationFn: async () =>
      (await http.delete<Enveloppe<Livre>>(`/books/${livreId}/cover`)).data.data,
    onSuccess: apres,
  })

  return { envoyer, retirer }
}
