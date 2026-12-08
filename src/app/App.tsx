import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { creerQueryClient } from '@/lib/queryClient'
import { routes } from './routes'

const routeur = createBrowserRouter(routes)

export function App() {
  const [queryClient] = useState(creerQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={routeur} />
    </QueryClientProvider>
  )
}
