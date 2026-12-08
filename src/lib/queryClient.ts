import { QueryClient } from '@tanstack/react-query'
import { ErreurApi } from './http'

/** Fabrique du client TanStack Query (une instance par application ou par test). */
export function creerQueryClient(): QueryClient {
  return new QueryClient({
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
}
