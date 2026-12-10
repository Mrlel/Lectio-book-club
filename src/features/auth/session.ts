import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Utilisateur } from '@/types/api'
import { recupererUtilisateur, seDeconnecter } from './api'

export const CLE_UTILISATEUR = ['utilisateur'] as const

/** Utilisateur connecté (null si aucun) ; source de vérité de la session côté SPA. */
export function useUtilisateur() {
  return useQuery({
    queryKey: CLE_UTILISATEUR,
    queryFn: recupererUtilisateur,
    staleTime: 5 * 60_000,
  })
}

/** Utilisateur connecté, à n'utiliser que sous la garde d'authentification. */
export function useUtilisateurConnecte(): Utilisateur {
  const { data } = useUtilisateur()

  if (!data) {
    throw new Error('useUtilisateurConnecte() doit être utilisé sous <GardeAuthentifie>.')
  }

  return data
}

/** Recharge l'utilisateur après connexion, inscription ou vérification. */
export function useRafraichirUtilisateur() {
  const queryClient = useQueryClient()

  return async () => {
    const utilisateur = await recupererUtilisateur()
    queryClient.setQueryData(CLE_UTILISATEUR, utilisateur)

    return utilisateur
  }
}

/** Déconnexion : vide tout le cache pour ne rien laisser du compte précédent. */
export function useDeconnexion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: seDeconnecter,
    onSettled: () => {
      queryClient.clear()
      queryClient.setQueryData(CLE_UTILISATEUR, null)
    },
  })
}
