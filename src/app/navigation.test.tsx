import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { rendreApplication } from '@/test/rendu'

describe('Navigation', () => {
  it("affiche la page d'accueil", async () => {
    rendreApplication('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: /lire, noter, retenir/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Votre carnet de lecture' })).toBeInTheDocument()
  })

  it('affiche une page 404 pour une URL inconnue et permet de revenir', async () => {
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/page/qui/n-existe-pas')

    expect(await screen.findByRole('heading', { name: /s’est égarée/i })).toBeInTheDocument()

    await utilisateur.click(screen.getByRole('link', { name: /retour à l’accueil/i }))

    expect(routeur.state.location.pathname).toBe('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: /lire, noter, retenir/i }),
    ).toBeInTheDocument()
  })
})
