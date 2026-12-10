import { createMemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { activerTransitionsDePage } from './transitionsDePage'

function routeurDeTest() {
  const routeur = createMemoryRouter(
    [
      { path: '/notes', element: null },
      { path: '/bibliotheque', element: null },
    ],
    { initialEntries: ['/notes'] },
  )
  const original = vi.spyOn(routeur, 'navigate').mockResolvedValue(undefined)
  activerTransitionsDePage(routeur)

  return { routeur, original }
}

describe('Transitions de page', () => {
  it('anime un changement de page', async () => {
    const { routeur, original } = routeurDeTest()

    await routeur.navigate('/bibliotheque', { replace: true })
    expect(original).toHaveBeenCalledWith('/bibliotheque', { viewTransition: true, replace: true })

    await routeur.navigate({ pathname: '../bibliotheque' })
    expect(original).toHaveBeenLastCalledWith(
      { pathname: '../bibliotheque' },
      { viewTransition: true },
    )
  })

  it('laisse instantanés les filtres, la recherche et l’historique', async () => {
    const { routeur, original } = routeurDeTest()

    await routeur.navigate('?onglet=citations')
    expect(original).toHaveBeenLastCalledWith('?onglet=citations', undefined)

    await routeur.navigate({ search: '?q=lettre' }, { replace: true })
    expect(original).toHaveBeenLastCalledWith({ search: '?q=lettre' }, { replace: true })

    await routeur.navigate(-1)
    expect(original).toHaveBeenLastCalledWith(-1, undefined)
  })

  it('respecte un choix explicite', async () => {
    const { routeur, original } = routeurDeTest()

    await routeur.navigate('/bibliotheque', { viewTransition: false })
    expect(original).toHaveBeenLastCalledWith('/bibliotheque', { viewTransition: false })
  })
})
