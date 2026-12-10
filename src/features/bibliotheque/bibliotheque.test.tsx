import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import {
  api,
  page,
  pageBibliotheque,
  simulerReferentiels,
  simulerSession,
  uneEntree,
  unLivre,
  unUtilisateur,
} from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

// PDF.js n'est pas chargé dans les tests : le nombre de pages du PDF est simulé.
vi.mock('@/features/lecteur/pdf', () => ({ nombrePagesPdf: async () => 212 }))

function simulerFiltres() {
  serveurTest.use(
    mswHttp.get(api('/my-library/filters'), () =>
      HttpResponse.json({
        data: { auteurs: [{ id: 'a-1', nom_complet: 'Mariama Bâ' }], genres: [] },
      }),
    ),
  )
}

describe('Ma bibliothèque', () => {
  it('affiche les livres, leur état et les compteurs par statut', async () => {
    simulerSession()
    simulerFiltres()
    serveurTest.use(
      mswHttp.get(api('/my-library'), () =>
        HttpResponse.json(
          pageBibliotheque(
            [
              uneEntree(),
              uneEntree({
                id: 'e-2',
                statut: 'a_lire',
                progression: 0,
                livre: unLivre({ id: 'l-2', titre: 'Climbié', auteurs: [] }),
              }),
            ],
            { en_cours: 1, a_lire: 1 },
          ),
        ),
      ),
    )
    rendreApplication('/bibliotheque')

    expect(await screen.findByRole('link', { name: /Une si longue lettre/ })).toHaveAttribute(
      'href',
      '/bibliotheque/e-1',
    )
    expect(screen.getByText('2 ouvrages')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'En cours 1' })).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'Progression de Une si longue lettre' }),
    ).toHaveAttribute('value', '25')
  })

  it('transmet le statut, la recherche et le tri à l’API et les garde dans l’URL', async () => {
    simulerSession()
    simulerFiltres()
    const requetes: URLSearchParams[] = []
    serveurTest.use(
      mswHttp.get(api('/my-library'), ({ request }) => {
        requetes.push(new URL(request.url).searchParams)
        return HttpResponse.json(pageBibliotheque([uneEntree()], { en_cours: 1 }))
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/bibliotheque')

    await utilisateur.click(await screen.findByRole('button', { name: 'Terminés 0' }))
    await waitFor(() => expect(requetes.at(-1)?.get('statut')).toBe('termine'))

    await utilisateur.type(
      screen.getByLabelText('Rechercher dans ma bibliothèque'),
      'lettre{Enter}',
    )
    await waitFor(() => expect(requetes.at(-1)?.get('q')).toBe('lettre'))

    await utilisateur.selectOptions(screen.getByLabelText('Tri'), 'lecture')
    await waitFor(() => expect(requetes.at(-1)?.get('tri')).toBe('lecture'))
    expect(routeur.state.location.search).toContain('statut=termine')
  })

  it('invite à ajouter un premier livre quand la bibliothèque est vide', async () => {
    simulerSession()
    simulerFiltres()
    serveurTest.use(mswHttp.get(api('/my-library'), () => HttpResponse.json(pageBibliotheque([]))))
    rendreApplication('/bibliotheque')

    expect(await screen.findByText('Votre bibliothèque est vide')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ajouter mon premier livre' })).toHaveAttribute(
      'href',
      '/bibliotheque/ajouter',
    )
  })
})

describe('Ajout d’un livre', () => {
  it('ajoute une fiche trouvée dans le catalogue, sans la dupliquer', async () => {
    simulerSession()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/books'), () =>
        HttpResponse.json(
          page([
            unLivre({ id: 'l-9', titre: 'L’Enfant noir', mon_entree_id: null }),
            unLivre({ id: 'l-8', titre: 'Le Regard du roi', mon_entree_id: 'e-8' }),
          ]),
        ),
      ),
      mswHttp.post(api('/my-library'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({ data: uneEntree({ id: 'e-9' }) }, { status: 201 })
      }),
      mswHttp.get(api('/my-library/e-9'), () =>
        HttpResponse.json({ data: uneEntree({ id: 'e-9' }) }),
      ),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/bibliotheque/ajouter')

    await utilisateur.type(await screen.findByLabelText('Titre, auteur ou ISBN'), 'camara')
    expect(await screen.findByRole('link', { name: 'Déjà dans ma bibliothèque' })).toHaveAttribute(
      'href',
      '/bibliotheque/e-8',
    )
    await utilisateur.click(screen.getByRole('button', { name: 'Choisir « L’Enfant noir »' }))
    await utilisateur.selectOptions(screen.getByLabelText('Statut'), 'en_cours')
    await utilisateur.click(screen.getByRole('button', { name: 'Ajouter à ma bibliothèque' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/bibliotheque/e-9'))
    expect(corps).toMatchObject({ livre_id: 'l-9', statut: 'en_cours', format: 'papier' })
  })

  it('saisit une nouvelle fiche, valide l’ISBN et rattache les erreurs du serveur', async () => {
    simulerSession()
    simulerReferentiels()
    let corps: Record<string, unknown> | null = null
    serveurTest.use(
      mswHttp.get(api('/books'), () => HttpResponse.json(page([]))),
      mswHttp.post(api('/my-library'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          {
            message: 'Données invalides.',
            errors: { 'livre.editeur': ['L’éditeur est trop long.'] },
          },
          { status: 422 },
        )
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/ajouter')

    await utilisateur.type(await screen.findByLabelText('Titre, auteur ou ISBN'), 'Climbié')
    await screen.findByText(/Aucun livre du catalogue ne correspond/)
    await utilisateur.click(screen.getByRole('button', { name: 'Saisir la fiche' }))

    expect(screen.getByLabelText('Titre')).toHaveValue('Climbié')
    await utilisateur.type(screen.getByLabelText('Nom du contributeur 1'), 'Bernard Dadié')
    await utilisateur.type(screen.getByLabelText(/^ISBN/), '9782070360245')
    await utilisateur.click(screen.getByRole('button', { name: 'Ajouter à ma bibliothèque' }))
    expect(await screen.findByText(/ISBN invalide/)).toBeInTheDocument()
    expect(corps).toBeNull()

    await utilisateur.clear(screen.getByLabelText(/^ISBN/))
    await utilisateur.type(screen.getByLabelText(/^ISBN/), '978-2-07-036024-6')
    await utilisateur.type(screen.getByLabelText(/^Nombre de pages/), '192')
    await utilisateur.click(screen.getByRole('checkbox', { name: 'Classique' }))
    await utilisateur.click(screen.getByRole('button', { name: 'Ajouter à ma bibliothèque' }))

    expect(await screen.findByText('L’éditeur est trop long.')).toBeInTheDocument()
    expect(corps).toMatchObject({
      statut: 'a_lire',
      livre: {
        titre: 'Climbié',
        isbn: '978-2-07-036024-6',
        nombre_pages: 192,
        langue: 'fr',
        genres: [12],
        auteurs: [{ nom: 'Bernard Dadié', role: 'auteur' }],
      },
    })
  })

  it('remplit le nombre de pages avec celui du PDF choisi, sans écraser une saisie', async () => {
    simulerSession()
    simulerReferentiels()
    serveurTest.use(mswHttp.get(api('/books'), () => HttpResponse.json(page([]))))
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/ajouter')

    await utilisateur.type(await screen.findByLabelText('Titre, auteur ou ISBN'), 'Climbié')
    await screen.findByText(/Aucun livre du catalogue ne correspond/)
    await utilisateur.click(screen.getByRole('button', { name: 'Saisir la fiche' }))
    const champPdf = screen.getByLabelText(/Fichier PDF du livre/)
    const pdf = new File(['%PDF-1.4'], 'climbie.pdf', { type: 'application/pdf' })
    await utilisateur.upload(champPdf, pdf)

    expect(await screen.findByText(/212 pages dans ce PDF/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Nombre de pages/)).toHaveValue('212')

    await utilisateur.clear(screen.getByLabelText(/^Nombre de pages/))
    await utilisateur.type(screen.getByLabelText(/^Nombre de pages/), '190')
    await utilisateur.upload(champPdf, pdf)
    expect(await screen.findByText(/212 pages dans ce PDF/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Nombre de pages/)).toHaveValue('190')
  })

  it('pré-remplit la fiche à partir de l’ISBN', async () => {
    simulerSession()
    simulerReferentiels()
    serveurTest.use(
      mswHttp.get(api('/books'), () => HttpResponse.json(page([]))),
      mswHttp.get(api('/books/isbn-lookup'), () =>
        HttpResponse.json({
          data: {
            source: 'open_library',
            proposition: {
              titre: 'Une si longue lettre',
              sous_titre: null,
              auteurs: ['Mariama Bâ'],
              editeur: 'NEA',
              annee_publication: 1979,
              nombre_pages: 131,
              isbn: '9782070360246',
            },
          },
        }),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/ajouter')

    await utilisateur.type(await screen.findByLabelText('Titre, auteur ou ISBN'), '2070360245')
    await utilisateur.click(await screen.findByRole('button', { name: 'Rechercher cet ISBN' }))

    expect(await screen.findByText('Fiche pré-remplie')).toBeInTheDocument()
    expect(screen.getByLabelText('Titre')).toHaveValue('Une si longue lettre')
    expect(screen.getByLabelText('Nom du contributeur 1')).toHaveValue('Mariama Bâ')
    expect(screen.getByLabelText(/^Nombre de pages/)).toHaveValue('131')
  })

  it('bloque l’ajout tant que l’adresse e-mail n’est pas vérifiée', async () => {
    simulerSession(unUtilisateur({ email_verifie: false }))
    simulerReferentiels()
    rendreApplication('/bibliotheque/ajouter')

    expect(await screen.findByText(/Confirmez d’abord votre adresse e-mail/)).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Saisir la fiche' }))
    expect(screen.getByRole('button', { name: 'Ajouter à ma bibliothèque' })).toBeDisabled()
  })
})

describe('Fiche d’un livre', () => {
  it('présente le livre et enregistre le suivi', async () => {
    simulerSession()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/my-library/e-1'), () => HttpResponse.json({ data: uneEntree() })),
      mswHttp.patch(api('/my-library/e-1'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({
          data: uneEntree({ statut: 'termine', page_actuelle: 160, progression: 100 }),
        })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1?onglet=suivi')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Une si longue lettre' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Roman épistolaire')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Modifier la fiche' })).toHaveAttribute(
      'href',
      '/bibliotheque/e-1/modifier',
    )

    const suivi = screen.getByRole('region', { name: 'Mon suivi' })
    await utilisateur.selectOptions(within(suivi).getByLabelText('Statut'), 'termine')
    await utilisateur.click(within(suivi).getByLabelText('4 étoiles'))
    await utilisateur.click(within(suivi).getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Suivi enregistré.')).toBeInTheDocument()
    expect(corps).toMatchObject({ statut: 'termine', appreciation: 4, page_actuelle: 40 })
  })

  it('termine un livre en cours d’un clic', async () => {
    simulerSession()
    let entree = uneEntree()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/my-library/e-1'), () => HttpResponse.json({ data: entree })),
      mswHttp.patch(api('/my-library/e-1'), async ({ request }) => {
        corps = await request.json()
        entree = uneEntree({ statut: 'termine', page_actuelle: 160, progression: 100 })
        return HttpResponse.json({ data: entree })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1')

    await utilisateur.click(await screen.findByRole('button', { name: 'J’ai terminé ce livre' }))

    await waitFor(() => expect(corps).toEqual({ statut: 'termine' }))
    // Confirmation éphémère, refermable.
    const message = await screen.findByRole('status')
    expect(message).toHaveTextContent('Livre terminé : il compte parmi vos livres lus.')
    await utilisateur.click(within(message).getByRole('button', { name: 'Fermer le message' }))
    expect(screen.queryByText(/Livre terminé/)).not.toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'J’ai terminé ce livre' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('ne propose pas de modifier une fiche partagée', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/my-library/e-1'), () =>
        HttpResponse.json({ data: uneEntree({ peut_modifier_fiche: false }) }),
      ),
    )
    rendreApplication('/bibliotheque/e-1')

    await screen.findByRole('heading', { level: 1, name: 'Une si longue lettre' })
    expect(screen.queryByRole('link', { name: 'Modifier la fiche' })).not.toBeInTheDocument()
  })

  it('retire le livre après confirmation', async () => {
    simulerSession()
    simulerFiltres()
    let supprime = false
    serveurTest.use(
      mswHttp.get(api('/my-library/e-1'), () => HttpResponse.json({ data: uneEntree() })),
      mswHttp.delete(api('/my-library/e-1'), () => {
        supprime = true
        return new HttpResponse(null, { status: 204 })
      }),
      mswHttp.get(api('/my-library'), () => HttpResponse.json(pageBibliotheque([]))),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/bibliotheque/e-1')

    await utilisateur.click(
      await screen.findByRole('button', { name: 'Retirer de ma bibliothèque' }),
    )
    const dialogue = await screen.findByRole('dialog', { name: 'Retirer ce livre ?' })
    await utilisateur.click(within(dialogue).getByRole('button', { name: 'Retirer' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/bibliotheque'))
    expect(supprime).toBe(true)
  })

  it('présente un livre d’un autre lecteur comme introuvable', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/my-library/e-x'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
    )
    rendreApplication('/bibliotheque/e-x')

    expect(await screen.findByText('Livre introuvable')).toBeInTheDocument()
  })
})
