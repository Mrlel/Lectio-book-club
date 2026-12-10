import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CLE_UTILISATEUR } from '@/features/auth/session'
import { http } from '@/lib/http'
import type { Enveloppe, SessionUtilisateur, Utilisateur } from '@/types/api'

const CLE_SESSIONS = ['profil', 'sessions'] as const

export interface DonneesProfil {
  nom: string
  pseudo: string
  email: string
  biographie: string | null
  langue: 'fr' | 'en'
  fuseau_horaire: string
}

export function useModifierProfil() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (donnees: Partial<DonneesProfil>) =>
      (await http.patch<Enveloppe<Utilisateur>>('/profile', donnees)).data.data,
    onSuccess: (utilisateur) => queryClient.setQueryData(CLE_UTILISATEUR, utilisateur),
  })
}

/** Photo de profil : envoi (multipart) ou retrait ; la session est mise à jour. */
export function useChangerPhoto() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: (_d, photo) => (photo ? 'Photo de profil enregistrée.' : 'Photo retirée.') },
    mutationFn: async (photo: File | null) => {
      if (!photo) return (await http.delete<Enveloppe<Utilisateur>>('/profile/photo')).data.data
      const corps = new FormData()
      corps.append('photo', photo)

      return (await http.post<Enveloppe<Utilisateur>>('/profile/photo', corps)).data.data
    },
    onSuccess: (utilisateur) => {
      queryClient.setQueryData(CLE_UTILISATEUR, utilisateur)
      // Les listes qui montrent mon avatar (membres, fil) se rechargent.
      void queryClient.invalidateQueries({ queryKey: ['communautes'] })
      void queryClient.invalidateQueries({ queryKey: ['publications'] })
    },
  })
}

export interface DonneesMotDePasse {
  current_password: string
  password: string
  password_confirmation: string
}

export function useChangerMotDePasse() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (donnees: DonneesMotDePasse) => {
      await http.put('/auth/user/password', donnees)
    },
    // Les autres sessions sont fermées par le serveur.
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: CLE_SESSIONS }),
  })
}

export function useSessions() {
  return useQuery({
    queryKey: CLE_SESSIONS,
    queryFn: async () =>
      (await http.get<Enveloppe<SessionUtilisateur[]>>('/profile/sessions')).data.data,
  })
}

export function useFermerSession() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Session fermée.' },
    mutationFn: async (empreinte: string) => {
      await http.delete(`/profile/sessions/${encodeURIComponent(empreinte)}`)
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: CLE_SESSIONS }),
  })
}

export function useFermerAutresSessions() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Vos autres sessions ont été fermées.' },
    mutationFn: async (password: string) => {
      await http.delete('/profile/sessions', { data: { password } })
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: CLE_SESSIONS }),
  })
}
