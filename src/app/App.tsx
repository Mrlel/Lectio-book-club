import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { creerQueryClient } from '@/lib/queryClient'
import { activerTransitionsDePage } from '@/lib/transitionsDePage'
import { routes } from './routes'

const routeur = activerTransitionsDePage(createBrowserRouter(routes))

export function App() {
  const [queryClient] = useState(creerQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={routeur} />
    </QueryClientProvider>
  )
}
