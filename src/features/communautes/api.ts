import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type {
  CodeRole,
  CodeRoleAttribuable,
  ApercuInvitation,
  Communaute,
  CommunautePublique,
  DemandeAdhesion,
  EntreeJournal,
  Invitation,
  InvitationCreee,
  MembreExclu,
  StatutDemande,
  ConfigurationPermissions,
  Enveloppe,
  MaCommunaute,
  MembreCommunaute,
  ModeAdhesion,
  Pagination,
  ParametresCommunaute,
  Visibilite,
} from '@/types/api'

/** Clés de cache, hiérarchiques : invalider ['communautes'] rafraîchit tout. */
export const cles = {
  toutes: ['communautes'] as const,
  miennes: ['communautes', 'miennes'] as const,
  decouverte: (recherche: string) => ['communautes', 'decouverte', recherche] as const,
  fiche: (slug: string) => ['communautes', 'fiche', slug] as const,
  membres: (slug: string, filtres: FiltresMembres = {}) =>
    ['communautes', 'fiche', slug, 'membres', filtres] as const,
  parametres: (slug: string) => ['communautes', 'fiche', slug, 'parametres'] as const,
  permissions: (slug: string) => ['communautes', 'fiche', slug, 'permissions'] as const,
  invitations: (slug: string, toutes: boolean) =>
    ['communautes', 'fiche', slug, 'invitations', toutes] as const,
  demandes: (slug: string, statut: StatutDemande) =>
    ['communautes', 'fiche', slug, 'demandes', statut] as const,
  exclus: (slug: string) => ['communautes', 'fiche', slug, 'exclus'] as const,
  journal: (slug: string) => ['communautes', 'fiche', slug, 'journal'] as const,
  mesDemandes: ['communautes', 'mes-demandes'] as const,
}

const url = (slug: string, chemin = '') => `/communities/${encodeURIComponent(slug)}${chemin}`

export function useMesCommunautes() {
  return useQuery({
    queryKey: cles.miennes,
    queryFn: async () => (await http.get<Enveloppe<MaCommunaute[]>>('/my-communities')).data.data,
  })
}

export function useDecouverte(recherche: string) {
  return useInfiniteQuery({
    queryKey: cles.decouverte(recherche),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await http.get<Pagination<CommunautePublique>>('/communities', {
          params: { page: pageParam, ...(recherche ? { q: recherche } : {}) },
        })
      ).data,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}

export function useCommunaute(slug: string) {
  return useQuery({
    queryKey: cles.fiche(slug),
    queryFn: async () => (await http.get<Enveloppe<Communaute>>(url(slug))).data.data,
  })
}

export interface FiltresMembres {
  q?: string
  role?: CodeRole | ''
}

export function useMembres(slug: string, filtres: FiltresMembres = {}, actif = true) {
  return useInfiniteQuery({
    queryKey: cles.membres(slug, filtres),
    initialPageParam: 1,
    enabled: actif,
    queryFn: async ({ pageParam }) =>
      (
        await http.get<Pagination<MembreCommunaute>>(url(slug, '/members'), {
          params: {
            page: pageParam,
            ...(filtres.q ? { q: filtres.q } : {}),
            ...(filtres.role ? { role: filtres.role } : {}),
          },
        })
      ).data,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}

export interface DonneesCommunaute {
  nom: string
  description: string | null
  visibilite: Visibilite
  mode_adhesion?: ModeAdhesion
}

export function useCreerCommunaute() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Communauté créée.' },
    mutationFn: async (donnees: DonneesCommunaute) =>
      (await http.post<Enveloppe<Communaute>>('/communities', donnees)).data.data,
    onSuccess: (communaute) => {
      queryClient.setQueryData(cles.fiche(communaute.slug), communaute)
      void queryClient.invalidateQueries({ queryKey: cles.miennes })
    },
  })
}

/** Invalide la fiche et la liste « mes communautés » après une modification. */
function useApresModification(slug: string) {
  const queryClient = useQueryClient()

  return (communaute?: Communaute) => {
    if (communaute) queryClient.setQueryData(cles.fiche(slug), communaute)
    void queryClient.invalidateQueries({ queryKey: cles.fiche(slug) })
    void queryClient.invalidateQueries({ queryKey: cles.miennes })
  }
}

export function useModifierCommunaute(slug: string) {
  const apres = useApresModification(slug)

  return useMutation({
    mutationFn: async (donnees: Partial<Omit<DonneesCommunaute, 'mode_adhesion'>>) =>
      (await http.patch<Enveloppe<Communaute>>(url(slug), donnees)).data.data,
    onSuccess: apres,
  })
}

/** Image de la communauté : envoi (multipart) ou retrait (null). */
export function useChangerImage(slug: string) {
  const apres = useApresModification(slug)
  const queryClient = useQueryClient()

  return useMutation({
    meta: {
      succes: (_d, image) => (image ? 'Image de la communauté enregistrée.' : 'Image retirée.'),
    },
    mutationFn: async (image: File | null) => {
      if (!image) return (await http.delete<Enveloppe<Communaute>>(url(slug, '/image'))).data.data
      const corps = new FormData()
      corps.append('image', image)

      return (await http.post<Enveloppe<Communaute>>(url(slug, '/image'), corps)).data.data
    },
    onSuccess: (communaute) => {
      apres(communaute)
      void queryClient.invalidateQueries({ queryKey: cles.toutes })
    },
  })
}

export function useChangerStatut(slug: string) {
  const apres = useApresModification(slug)

  return useMutation({
    meta: {
      succes: (_d, action) => (action === 'close' ? 'Communauté fermée.' : 'Communauté rouverte.'),
    },
    mutationFn: async (action: 'close' | 'reopen') =>
      (await http.post<Enveloppe<Communaute>>(url(slug, `/${action}`))).data.data,
    onSuccess: apres,
  })
}

export function useSupprimerCommunaute(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Communauté supprimée.' },
    mutationFn: async (password: string) => {
      await http.delete(url(slug), { data: { password } })
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: cles.fiche(slug) })
      void queryClient.invalidateQueries({ queryKey: cles.toutes })
    },
  })
}

export function useParametres(slug: string) {
  return useQuery({
    queryKey: cles.parametres(slug),
    queryFn: async () =>
      (await http.get<Enveloppe<ParametresCommunaute>>(url(slug, '/settings'))).data.data,
  })
}

export function useModifierParametres(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (donnees: Partial<ParametresCommunaute>) =>
      (await http.put<Enveloppe<ParametresCommunaute>>(url(slug, '/settings'), donnees)).data.data,
    onSuccess: (parametres) => queryClient.setQueryData(cles.parametres(slug), parametres),
  })
}

export function usePermissions(slug: string, actif = true) {
  return useQuery({
    queryKey: cles.permissions(slug),
    enabled: actif,
    queryFn: async () =>
      (await http.get<Enveloppe<ConfigurationPermissions>>(url(slug, '/permissions'))).data.data,
  })
}

export function useModifierPermissions(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (matrice: ConfigurationPermissions['matrice']) =>
      (
        await http.put<Enveloppe<ConfigurationPermissions>>(url(slug, '/permissions'), {
          permissions: matrice,
        })
      ).data.data,
    onSuccess: (configuration) => {
      queryClient.setQueryData(cles.permissions(slug), configuration)
      void queryClient.invalidateQueries({ queryKey: cles.fiche(slug) })
    },
  })
}

/** Rafraîchit la fiche (compteur, permissions) et les listes de membres. */
function useApresChangementMembres(slug: string) {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: cles.fiche(slug) })
    void queryClient.invalidateQueries({ queryKey: cles.miennes })
  }
}

export function useChangerRole(slug: string) {
  const apres = useApresChangementMembres(slug)

  return useMutation({
    meta: { succes: 'Rôle modifié.' },
    mutationFn: async ({ membreId, role }: { membreId: string; role: CodeRoleAttribuable }) =>
      (await http.patch<Enveloppe<MembreCommunaute>>(url(slug, `/members/${membreId}`), { role }))
        .data.data,
    onSuccess: apres,
  })
}

export function useExclureMembre(slug: string) {
  const apres = useApresChangementMembres(slug)

  return useMutation({
    meta: { succes: 'Membre exclu de la communauté.' },
    mutationFn: async ({ membreId, motif }: { membreId: string; motif: string }) => {
      await http.delete(url(slug, `/members/${membreId}`), { data: motif ? { motif } : {} })
    },
    onSuccess: apres,
  })
}

export function useQuitterCommunaute(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Vous avez quitté la communauté.' },
    mutationFn: async () => {
      await http.post(url(slug, '/leave'))
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: cles.fiche(slug) })
      void queryClient.invalidateQueries({ queryKey: cles.toutes })
    },
  })
}

export function useTransfererPropriete(slug: string) {
  const apres = useApresModification(slug)

  return useMutation({
    meta: { succes: 'Propriété transférée.' },
    mutationFn: async ({ membreId, password }: { membreId: string; password: string }) =>
      (
        await http.post<Enveloppe<Communaute>>(url(slug, '/transfer-ownership'), {
          membre_id: membreId,
          password,
        })
      ).data.data,
    onSuccess: apres,
  })
}

// --- Adhésion : invitations, demandes, modération ----------------------------

/** Aperçu de la communauté d'un code d'invitation (le code part dans le corps, jamais dans l'URL). */
export function useApercuInvitation(code: string) {
  return useQuery({
    // Hors de ['communautes'] : rejoindre ne doit pas relancer l'aperçu (essais limités).
    queryKey: ['apercu-invitation', code],
    enabled: code.replace(/[^A-Za-z0-9]/g, '').length === 12,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () =>
      (await http.post<Enveloppe<ApercuInvitation>>('/join/preview', { code })).data.data,
  })
}

export function useRejoindre() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Bienvenue dans la communauté !' },
    mutationFn: async (code: string) =>
      (await http.post<Enveloppe<{ slug: string; nom: string }>>('/join', { code })).data.data,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: cles.toutes }),
  })
}

export function useMesDemandes() {
  return useQuery({
    queryKey: cles.mesDemandes,
    queryFn: async () =>
      (await http.get<Enveloppe<DemandeAdhesion[]>>('/my-join-requests')).data.data,
  })
}

export function useDemanderAdhesion(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Demande d’adhésion envoyée.' },
    mutationFn: async (message: string | null) =>
      (await http.post<Enveloppe<DemandeAdhesion>>(url(slug, '/join-requests'), { message })).data
        .data,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: cles.toutes }),
  })
}

export function useAnnulerDemande() {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Demande annulée.' },
    mutationFn: async (id: string) => {
      await http.delete(`/my-join-requests/${encodeURIComponent(id)}`)
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: cles.toutes }),
  })
}

export function useInvitations(slug: string, toutes = false) {
  return useQuery({
    queryKey: cles.invitations(slug, toutes),
    queryFn: async () =>
      (
        await http.get<Pagination<Invitation>>(url(slug, '/invitations'), {
          params: { etat: toutes ? 'toutes' : 'actives' },
        })
      ).data.data,
  })
}

export interface OptionsInvitation {
  libelle: string | null
  utilisations_max: number | null
  duree_jours: number | null
}

export function useCreerInvitation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (options: OptionsInvitation) =>
      (await http.post<InvitationCreee>(url(slug, '/invitations'), options)).data,
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ['communautes', 'fiche', slug, 'invitations'],
      }),
  })
}

/** Invite un lecteur précis par son pseudo : il reçoit une notification. */
export function useInviterLecteur(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: {
      succes: (invitation) =>
        `Invitation envoyée à ${(invitation as { destinataire?: { nom: string } | null }).destinataire?.nom ?? 'ce lecteur'}.`,
    },
    mutationFn: async (pseudo: string) =>
      (await http.post<Enveloppe<Invitation>>(url(slug, '/invitations/direct'), { pseudo })).data
        .data,
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ['communautes', 'fiche', slug, 'invitations'],
      }),
  })
}

export function useRevoquerInvitation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Invitation révoquée.' },
    mutationFn: async (id: string) => {
      await http.delete(url(slug, `/invitations/${encodeURIComponent(id)}`))
    },
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ['communautes', 'fiche', slug, 'invitations'],
      }),
  })
}

export function useDemandes(slug: string, statut: StatutDemande = 'en_attente') {
  return useQuery({
    queryKey: cles.demandes(slug, statut),
    queryFn: async () =>
      (
        await http.get<Pagination<DemandeAdhesion>>(url(slug, '/join-requests'), {
          params: { statut },
        })
      ).data.data,
  })
}

/** Accepter ou refuser : la fiche (compteur, membres) et les listes sont rafraîchies. */
export function useTraiterDemande(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Demande traitée.' },
    mutationFn: async ({
      id,
      decision,
      motif,
    }: {
      id: string
      decision: 'accept' | 'reject'
      motif?: string | null
    }) => {
      await http.post(url(slug, `/join-requests/${encodeURIComponent(id)}/${decision}`), {
        ...(decision === 'reject' ? { motif: motif ?? null } : {}),
      })
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: cles.fiche(slug) }),
  })
}

export function useExclus(slug: string) {
  return useQuery({
    queryKey: cles.exclus(slug),
    queryFn: async () =>
      (await http.get<Pagination<MembreExclu>>(url(slug, '/excluded-members'))).data.data,
  })
}

export function useLeverExclusion(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    meta: { succes: 'Exclusion levée.' },
    mutationFn: async (id: string) => {
      await http.delete(url(slug, `/excluded-members/${encodeURIComponent(id)}`))
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cles.exclus(slug) })
      void queryClient.invalidateQueries({ queryKey: cles.journal(slug) })
    },
  })
}

export function useJournal(slug: string, actif = true) {
  return useInfiniteQuery({
    queryKey: cles.journal(slug),
    initialPageParam: 1,
    enabled: actif,
    queryFn: async ({ pageParam }) =>
      (
        await http.get<Pagination<EntreeJournal>>(url(slug, '/activity'), {
          params: { page: pageParam },
        })
      ).data,
    getNextPageParam: ({ meta }) =>
      meta.current_page < meta.last_page ? meta.current_page + 1 : undefined,
  })
}
