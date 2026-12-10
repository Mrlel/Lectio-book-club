import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ErreurApi } from './http'
import { toast } from './toast'

const CLE_UTILISATEUR = ['utilisateur']

/** Fabrique du client TanStack Query (une instance par application ou par test). */
export function creerQueryClient(): QueryClient {
  /*
   * Session expirée ou compte suspendu en cours d'utilisation : on oublie
   * l'utilisateur, et la garde d'authentification renvoie vers la connexion.
   */
  const surErreur = (erreur: unknown) => {
    if (
      erreur instanceof ErreurApi &&
      erreur.sessionPerdue &&
      queryClient.getQueryData(CLE_UTILISATEUR)
    ) {
      queryClient.setQueryData(CLE_UTILISATEUR, null)
    }
  }

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: surErreur }),
    mutationCache: new MutationCache({
      onError: surErreur,
      // Confirmation déclarée par l'action (`meta.succes`), affichée en toast.
      onSuccess: (donnees, variables, _contexte, mutation) => {
        const succes = mutation.meta?.succes
        const texte = typeof succes === 'function' ? succes(donnees, variables) : succes
        if (texte) toast.succes(texte)
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // On ne réessaie pas les erreurs « métier » (401, 403, 404, 422…).
        retry: (tentatives, erreur) =>
          !(erreur instanceof ErreurApi && erreur.statut >= 400 && erreur.statut < 500) &&
          tentatives < 2,
      },
      mutations: { retry: false },
    },
  })

  return queryClient
}
