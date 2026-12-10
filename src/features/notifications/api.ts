import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type { Enveloppe, InvitationRecue, NotificationLectio, Pagination } from '@/types/api'

export type EtatNotifications = 'toutes' | 'non_lues'

type PageNotifications = Pagination<NotificationLectio> & { meta: { non_lues: number } }

/** Toutes les minutes tant que l'onglet est visible : pas de service temps réel payant. */
const INTERVALLE = 60_000

export function useCompteurNotifications() {
  return useQuery({
    queryKey: ['notifications', 'compteur'],
    queryFn: async () =>
      (await http.get<Enveloppe<{ non_lues: number }>>('/notifications/unread-count')).data.data
        .non_lues,
    refetchInterval: INTERVALLE,
    refetchIntervalInBackground: false,
    staleTime: 15_000,
  })
}

export function useNotifications(etat: EtatNotifications) {
  return useInfiniteQuery({
    queryKey: ['notifications', 'liste', etat],
    queryFn: async ({ pageParam }) =>
      (
        await http.get<PageNotifications>('/notifications', {
          params: { etat, page: pageParam },
        })
      ).data,
    initialPageParam: 1,
    getNextPageParam: (derniere) =>
      derniere.meta.current_page < derniere.meta.last_page
        ? derniere.meta.current_page + 1
        : undefined,
    refetchInterval: INTERVALLE,
    staleTime: 0,
  })
}

function useRafraichir() {
  const queryClient = useQueryClient()

  return () => void queryClient.invalidateQueries({ queryKey: ['notifications'] })
}

export function useLireNotification() {
  const rafraichir = useRafraichir()

  return useMutation({
    mutationFn: async (id: string) => {
      await http.post(`/notifications/${encodeURIComponent(id)}/read`)
    },
    onSuccess: rafraichir,
  })
}

export function useToutLire() {
  const rafraichir = useRafraichir()

  return useMutation({
    mutationFn: async () => {
      await http.post('/notifications/read-all')
    },
    onSuccess: rafraichir,
  })
}

export function useSupprimerNotification() {
  const rafraichir = useRafraichir()

  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/notifications/${encodeURIComponent(id)}`)
    },
    onSuccess: rafraichir,
  })
}

export function useInvitationsRecues() {
  return useQuery({
    queryKey: ['invitations-recues'],
    queryFn: async () =>
      (await http.get<Enveloppe<InvitationRecue[]>>('/my-invitations')).data.data,
    staleTime: 0,
  })
}

export function useRepondreInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, accepter }: { id: string; accepter: boolean }) =>
      accepter
        ? (
            await http.post<Enveloppe<{ slug: string; nom: string }>>(
              `/my-invitations/${encodeURIComponent(id)}/accept`,
            )
          ).data.data
        : (await http.post(`/my-invitations/${encodeURIComponent(id)}/decline`), null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['invitations-recues'] })
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
      void queryClient.invalidateQueries({ queryKey: ['communautes'] })
    },
  })
}
