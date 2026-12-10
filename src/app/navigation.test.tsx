import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page, simulerSession, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

describe('Navigation', () => {
  it("affiche la page d'accueil publique", async () => {
    simulerSession(null)
    rendreApplication('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: /carnet de lecture numérique/i }),
    ).toBeInTheDocument()
    // Les livres connus défilent (une copie visible des lecteurs d'écran).
    expect(
      screen.getByRole('img', { name: 'Une si longue lettre, Mariama Bâ' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Créer un compte' })).toBeInTheDocument()
  })

  it('affiche une page 404 pour une URL inconnue et permet de revenir', async () => {
    simulerSession(null)
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/page/qui/n-existe-pas')

    expect(await screen.findByRole('heading', { name: /s’est égarée/i })).toBeInTheDocument()

    await utilisateur.click(screen.getByRole('link', { name: /retour à l’accueil/i }))

    expect(routeur.state.location.pathname).toBe('/')
  })

  it('renvoie un visiteur vers la connexion en mémorisant la page demandée', async () => {
    simulerSession(null)
    const { routeur } = rendreApplication('/communautes?onglet=decouvrir')

    expect(
      await screen.findByRole('heading', { name: /heureux des*vous revoir/i }),
    ).toBeInTheDocument()
    expect(routeur.state.location.pathname).toBe('/connexion')
    expect(new URLSearchParams(routeur.state.location.search).get('retour')).toBe(
      '/communautes?onglet=decouvrir',
    )
  })

  it('redirige un utilisateur connecté qui ouvre la page de connexion', async () => {
    simulerSession(unUtilisateur())
    const { routeur } = rendreApplication('/connexion')

    expect(await screen.findByRole('heading', { name: /bonjour|bonsoir/i })).toBeInTheDocument()
    expect(routeur.state.location.pathname).toBe('/tableau-de-bord')
  })

  it('renvoie vers la connexion quand la session expire en cours d’utilisation', async () => {
    simulerSession(unUtilisateur())
    const { routeur } = rendreApplication('/tableau-de-bord')
    expect(await screen.findByRole('heading', { name: /bonjour|bonsoir/i })).toBeInTheDocument()

    serveurTest.use(
      mswHttp.get(api('/communities'), () =>
        HttpResponse.json({ message: 'Authentification requise.' }, { status: 401 }),
      ),
    )
    await routeur.navigate('/communautes?onglet=decouvrir')

    expect(
      await screen.findByRole('heading', { name: /heureux des*vous revoir/i }),
    ).toBeInTheDocument()
  })

  it('affiche la navigation principale et les communautés de l’utilisateur', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/communities'), () => HttpResponse.json(page([]))),
      mswHttp.get(api('/my-communities'), () =>
        HttpResponse.json({
          data: [
            {
              id: 'c-1',
              slug: 'club-du-jeudi',
              nom: 'Club du jeudi',
              description: null,
              visibilite: 'privee',
              statut: 'active',
              nombre_membres: 4,
              mon_role: { code: 'membre', libelle: 'Membre' },
              rejoint_le: '2026-03-01T10:00:00+00:00',
            },
          ],
        }),
      ),
    )
    rendreApplication('/communautes')

    const navigation = await screen.findByRole('navigation', { name: 'Navigation principale' })
    expect(navigation).toHaveTextContent('Communautés')
    expect(await screen.findByRole('link', { name: 'Club du jeudi' })).toHaveAttribute(
      'href',
      '/communautes/club-du-jeudi',
    )
  })
})

describe('Navigation mobile', () => {
  it('ouvre le sommaire avec toutes les rubriques, et le referme en naviguant', async () => {
    simulerSession(unUtilisateur())
    const utilisateur = userEvent.setup()
    rendreApplication('/tableau-de-bord')

    const barre = await screen.findByRole('navigation', { name: 'Navigation' })
    expect(within(barre).getByRole('link', { name: /Accueil/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await utilisateur.click(within(barre).getByRole('button', { name: /Sommaire/ }))

    const sommaire = await screen.findByRole('navigation', { name: 'Sommaire' })
    for (const rubrique of ['Carnets', 'Notes', 'Objectifs', 'Statistiques', 'Favoris']) {
      expect(within(sommaire).getByRole('link', { name: new RegExp(rubrique) })).toBeInTheDocument()
    }
    await utilisateur.click(within(sommaire).getByRole('link', { name: /Carnets/ }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mes carnets' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Sommaire' })).not.toBeInTheDocument()
  })
})
