import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type {
  Commentaire,
  ContenuSignale,
  Enveloppe,
  MotifSignalement,
  Pagination,
  Publication,
  Reactions,
  TypePublication,
  TypeReaction,
} from '@/types/api'

/**
 * Espace d'une publication : le slug d'une communauté, ou null pour l'espace
 * public. Les mêmes écrans servent aux deux ; seule l'adresse change.
 */
export type Espace = string | null

const prefixe = (espace: Espace) => (espace ? `/communities/${encodeURIComponent(espace)}` : '')
const cleEspace = (espace: Espace) => espace ?? '@public'

export interface FiltresFil {
  type?: TypePublication | ''
  statut?: 'en_attente' | 'masquee'
  auteur?: 'moi'
}

export const cles = {
  toutes: ['publications'] as const,
  espace: (espace: Espace) => ['publications', cleEspace(espace)] as const,
  fil: (espace: Espace, filtres: FiltresFil) =>
    ['publications', cleEspace(espace), 'fil', filtres] as const,
  publication: (espace: Espace, id: string) =>
    ['publications', cleEspace(espace), 'publication', id] as const,
  commentaires: (espace: Espace, id: string) =>
    ['publications', cleEspace(espace), 'commentaires', id] as const,
  favoris: ['publications', 'favoris'] as const,
  signalements: (slug: string) => ['publications', slug, 'signalements'] as const,
}

/** Adresse d'une publication dans l'application. */
export const lienPublication = (espace: Espace, id: string) =>
  espace ? `/communautes/${espace}/publications/${id}` : `/fil/${id}`

type PageFil = Pagination<Publication> & { meta: { en_attente: number | null } }

export function useFil(espace: Espace, filtres: FiltresFil = {}, actif = true) {
  return useInfiniteQuery({
    queryKey: cles.fil(espace, filtres),
    initialPageParam: 1,
    enabled: actif,
    queryFn: async ({ pageParam }) =>
      (
        await http.get<PageFil>(`${prefixe(espace)}/posts`, {
          params: {
            page: pageParam,
            ...(filtres.type ? { type: filtres.type } : {}),
            ...(filtres.statut ? { statut: filtres.statut } : {}),
            ...(filtres.auteur ? { auteur: filtres.auteur } : {}),
          },
        })
      ).data,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}

export function usePublication(espace: Espace, id: string) {
  return useQuery({
    queryKey: cles.publication(espace, id),
    queryFn: async () =>
      (await http.get<Enveloppe<Publication>>(`${prefixe(espace)}/posts/${encodeURIComponent(id)}`))
        .data.data,
  })
}

export interface DonneesPublication {
  type: TypePublication
  contenu: string
  livre_id: string | null
  note_lecture_id: string | null
  citation_id: string | null
  appreciation: number | null
}

/** Toute écriture rafraîchit l'espace (fil, publication, commentaires). */
function useRafraichir(espace: Espace) {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: cles.espace(espace) })
    void queryClient.invalidateQueries({ queryKey: cles.favoris })
  }
}

export function useCreerPublication(espace: Espace) {
  const rafraichir = useRafraichir(espace)

  return useMutation({
    meta: {
      succes: (publication) =>
        (publication as { statut?: string }).statut === 'en_attente'
          ? null
          : 'Publication partagée.',
    },
    mutationFn: async (donnees: DonneesPublication) =>
      (await http.post<Enveloppe<Publication>>(`${prefixe(espace)}/posts`, donnees)).data.data,
    onSuccess: rafraichir,
  })
}

export function useModifierPublication(espace: Espace) {
  const rafraichir = useRafraichir(espace)

  return useMutation({
    meta: { succes: 'Publication modifiée.' },
    mutationFn: async ({
      id,
      ...donnees
    }: {
      id: string
      contenu: string
      appreciation?: number | null
    }) =>
      (
        await http.patch<Enveloppe<Publication>>(
          `${prefixe(espace)}/posts/${encodeURIComponent(id)}`,
          donnees,
        )
      ).data.data,
    onSuccess: rafraichir,
  })
}

export function useSupprimerPublication(espace: Espace) {
  const rafraichir = useRafraichir(espace)

  return useMutation({
    meta: { succes: 'Publication supprimée.' },
    mutationFn: async (id: string) => {
      await http.delete(`${prefixe(espace)}/posts/${encodeURIComponent(id)}`)
    },
    onSuccess: rafraichir,
  })
}

export type ActionModeration = 'approve' | 'hide' | 'restore' | 'pin' | 'unpin'

export function useModererPublication(espace: Espace) {
  const rafraichir = useRafraichir(espace)

  return useMutation({
    meta: {
      succes: (_d, variables) =>
        (
          ({
            hide: 'Publication masquée.',
            restore: 'Publication rétablie.',
            pin: 'Publication épinglée.',
            unpin: 'Publication désépinglée.',
            approve: 'Publication validée.',
          }) as Record<string, string>
        )[(variables as { action: string }).action] ?? null,
    },
    mutationFn: async ({
      id,
      action,
      motif,
    }: {
      id: string
      action: ActionModeration
      motif?: string | null
    }) => {
      const url = `${prefixe(espace)}/posts/${encodeURIComponent(id)}`
      if (action === 'pin') await http.put(`${url}/pin`)
      else if (action === 'unpin') await http.delete(`${url}/pin`)
      else await http.post(`${url}/${action}`, action === 'hide' ? { motif: motif ?? null } : {})
    },
    onSuccess: rafraichir,
  })
}

/** Réagir (ou retirer sa réaction, type null) ; renvoie les compteurs à jour. */
export function useReagir(espace: Espace, cible: 'posts' | 'comments', id: string) {
  return useMutation({
    mutationFn: async (type: TypeReaction | null) => {
      const url = `${prefixe(espace)}/${cible}/${encodeURIComponent(id)}/reaction`
      const reponse = type
        ? await http.put<Enveloppe<Reactions>>(url, { type })
        : await http.delete<Enveloppe<Reactions>>(url)

      return reponse.data.data
    },
  })
}

export function useFavori(espace: Espace, id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: {
      succes: (_d, ajouter) => (ajouter ? 'Ajouté à vos favoris.' : 'Retiré de vos favoris.'),
    },
    mutationFn: async (ajouter: boolean) => {
      const url = `${prefixe(espace)}/posts/${encodeURIComponent(id)}/bookmark`
      const reponse = ajouter
        ? await http.put<Enveloppe<{ en_favori: boolean }>>(url)
        : await http.delete<Enveloppe<{ en_favori: boolean }>>(url)

      return reponse.data.data.en_favori
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: cles.favoris }),
  })
}

export function useMesFavoris() {
  return useInfiniteQuery({
    queryKey: cles.favoris,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (await http.get<Pagination<Publication>>('/my-bookmarks', { params: { page: pageParam } }))
        .data,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}

export function useCommentaires(espace: Espace, publicationId: string) {
  return useInfiniteQuery({
    queryKey: cles.commentaires(espace, publicationId),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await http.get<Pagination<Commentaire>>(
          `${prefixe(espace)}/posts/${encodeURIComponent(publicationId)}/comments`,
          { params: { page: pageParam } },
        )
      ).data,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}

export function useCommenter(espace: Espace, publicationId: string) {
  const rafraichir = useRafraichir(espace)

  return useMutation({
    mutationFn: async ({ contenu, parentId }: { contenu: string; parentId?: string | null }) =>
      (
        await http.post<Enveloppe<Commentaire>>(
          `${prefixe(espace)}/posts/${encodeURIComponent(publicationId)}/comments`,
          { contenu, parent_id: parentId ?? null },
        )
      ).data.data,
    onSuccess: rafraichir,
  })
}

export function useActionCommentaire(espace: Espace) {
  const rafraichir = useRafraichir(espace)

  return useMutation({
    mutationFn: async ({
      id,
      action,
      contenu,
    }: {
      id: string
      action: 'modifier' | 'supprimer' | 'masquer' | 'retablir'
      contenu?: string
    }) => {
      const url = `${prefixe(espace)}/comments/${encodeURIComponent(id)}`
      if (action === 'modifier') await http.patch(url, { contenu })
      else if (action === 'supprimer') await http.delete(url)
      else await http.post(`${url}/${action === 'masquer' ? 'hide' : 'restore'}`)
    },
    onSuccess: rafraichir,
  })
}

export function useSignaler(espace: Espace) {
  return useMutation({
    mutationFn: async ({
      cible,
      id,
      motif,
      details,
    }: {
      cible: 'posts' | 'comments'
      id: string
      motif: MotifSignalement
      details: string | null
    }) =>
      (
        await http.post<{ message: string }>(
          `${prefixe(espace)}/${cible}/${encodeURIComponent(id)}/report`,
          { motif, details },
        )
      ).data.message,
  })
}

export function useSignalements(slug: string, actif = true) {
  return useQuery({
    queryKey: cles.signalements(slug),
    enabled: actif,
    queryFn: async () =>
      (
        await http.get<Enveloppe<ContenuSignale[]>>(
          `/communities/${encodeURIComponent(slug)}/reports`,
        )
      ).data.data,
  })
}

export function useTraiterSignalement(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      decision,
      motif,
    }: {
      id: string
      decision: 'masquer' | 'rejeter'
      motif?: string | null
    }) => {
      await http.post(
        `/communities/${encodeURIComponent(slug)}/reports/${encodeURIComponent(id)}/resolve`,
        { decision, motif: motif ?? null },
      )
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cles.signalements(slug) })
      void queryClient.invalidateQueries({ queryKey: cles.espace(slug) })
      void queryClient.invalidateQueries({ queryKey: ['communautes', 'fiche', slug, 'journal'] })
    },
  })
}
