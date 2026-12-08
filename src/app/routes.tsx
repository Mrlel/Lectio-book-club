import type { RouteObject } from 'react-router'
import { AccueilPage } from '@/features/accueil/pages/AccueilPage'
import { PageIntrouvable } from './pages/PageIntrouvable'
import { ErreurRoute } from './pages/ErreurRoute'

/**
 * Définition des routes de l'application (chemins en français).
 * Exportée séparément du routeur pour être réutilisée dans les tests
 * avec un routeur en mémoire.
 */
export const routes: RouteObject[] = [
  {
    errorElement: <ErreurRoute />,
    children: [
      { index: true, element: <AccueilPage /> },
      { path: '*', element: <PageIntrouvable /> },
    ],
  },
]
