import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '@/app/routes'
import { creerQueryClient } from '@/lib/queryClient'

/** Affiche l'application complète à l'URL donnée, avec un routeur en mémoire. */
export function rendreApplication(url = '/') {
  const routeur = createMemoryRouter(routes, { initialEntries: [url] })
  const queryClient = creerQueryClient()

  return {
    routeur,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={routeur} />
      </QueryClientProvider>,
    ),
  }
}
