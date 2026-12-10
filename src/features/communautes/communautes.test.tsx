import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page, simulerSession, uneCommunaute, unMembre, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

describe('Création d’une communauté', () => {
  it('envoie le formulaire puis ouvre la nouvelle communauté', async () => {
    simulerSession(unUtilisateur())
    let corps: unknown = null
    const creee = uneCommunaute({ slug: 'cercle-poesie', nom: 'Cercle poésie' })
    serveurTest.use(
      mswHttp.post(api('/communities'), async ({ request }) => {
        corps = await request.json()

        return HttpResponse.json({ data: creee }, { status: 201 })
      }),
      mswHttp.get(api('/communities/cercle-poesie'), () => HttpResponse.json({ data: creee })),
      mswHttp.get(api('/communities/cercle-poesie/members'), () => HttpResponse.json(page([]))),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/nouvelle-communaute')

    await utilisateur.type(await screen.findByLabelText('Nom'), 'Cercle poésie')
    await utilisateur.click(screen.getByLabelText(/^Publique/))
    await utilisateur.click(screen.getByRole('button', { name: 'Créer la communauté' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/communautes/cercle-poesie'))
    expect(corps).toEqual({
      nom: 'Cercle poésie',
      description: null,
      visibilite: 'publique',
      mode_adhesion: 'sur_invitation',
    })
  })

  it('bloque la création tant que l’adresse e-mail n’est pas vérifiée', async () => {
    simulerSession(unUtilisateur({ email_verifie: false }))
    rendreApplication('/nouvelle-communaute')

    expect(await screen.findByRole('button', { name: 'Créer la communauté' })).toBeDisabled()
    expect(screen.getByText(/confirmez d’abord votre adresse e-mail/i)).toBeInTheDocument()
  })
})

describe('Espace d’une communauté', () => {
  it('présente une communauté introuvable sans dire si elle existe', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/communities/secrete'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
    )
    rendreApplication('/communautes/secrete')

    expect(await screen.findByText('Communauté introuvable')).toBeInTheDocument()
  })

  it('montre la fiche publique à un non-membre, sans onglets internes', async () => {
    simulerSession(unUtilisateur())
    const {
      mon_role: _role,
      mes_permissions: _permissions,
      statut: _statut,
      ...publique
    } = uneCommunaute({
      visibilite: 'publique',
    })
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () => HttpResponse.json({ data: publique })),
    )
    rendreApplication('/communautes/club-du-jeudi')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Club du jeudi' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/réservé à ses membres/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Membres' })).not.toBeInTheDocument()
  })

  it('donne une image à la communauté depuis ses paramètres', async () => {
    simulerSession(unUtilisateur())
    let communaute = uneCommunaute()
    const image = '/storage/communautes/club.webp'
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () => HttpResponse.json({ data: communaute })),
      mswHttp.post(api('/communities/club-du-jeudi/image'), () => {
        communaute = uneCommunaute({ image_url: image })
        return HttpResponse.json({ data: communaute })
      }),
      mswHttp.delete(api('/communities/club-du-jeudi/image'), () => {
        communaute = uneCommunaute({ image_url: null })
        return HttpResponse.json({ data: communaute })
      }),
    )
    const utilisateur = userEvent.setup()
    const { container } = rendreApplication('/communautes/club-du-jeudi/parametres')

    await utilisateur.upload(
      await screen.findByLabelText('Choisir l’image de la communauté'),
      new File(['jpeg'], 'club.jpg', { type: 'image/jpeg' }),
    )

    expect(await screen.findByRole('button', { name: 'Changer l’image' })).toBeInTheDocument()
    // En-tête de l'espace et aperçu des paramètres.
    await waitFor(() => expect(container.querySelectorAll(`img[src="${image}"]`)).toHaveLength(2))

    await utilisateur.click(screen.getByRole('button', { name: 'Retirer' }))
    expect(await screen.findByRole('button', { name: 'Ajouter une image' })).toBeInTheDocument()
    expect(container.querySelector(`img[src="${image}"]`)).toBeNull()
  })

  it('masque les paramètres à un simple membre', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({
          data: uneCommunaute({
            mon_role: { code: 'membre', libelle: 'Membre' },
            mes_permissions: ['membres.voir'],
          }),
        }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/members'), () =>
        HttpResponse.json(page([unMembre()])),
      ),
    )
    rendreApplication('/communautes/club-du-jeudi')

    expect(await screen.findByRole('link', { name: 'Membres' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Paramètres' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitter la communauté' })).toBeInTheDocument()
  })
})

describe('Gestion des membres', () => {
  const administrateur = uneCommunaute({
    mon_role: { code: 'administrateur', libelle: 'Administrateur' },
  })

  function simulerMembres(
    membres = [
      unMembre({ id: 'm-1', actions: { changer_role: true, exclure: true } }),
      unMembre({
        id: 'm-2',
        utilisateur: { id: 'u-3', nom: 'Mariam Diallo', pseudo: 'mariam' },
        role: { code: 'proprietaire', libelle: 'Propriétaire', niveau: 100 },
      }),
    ],
  ) {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: administrateur }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/members'), () =>
        HttpResponse.json(page(membres)),
      ),
    )
  }

  it('ne propose que les actions autorisées par le serveur', async () => {
    simulerMembres()
    rendreApplication('/communautes/club-du-jeudi/membres')

    expect(await screen.findByRole('button', { name: 'Exclure Yao Brou' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Exclure Mariam Diallo' })).not.toBeInTheDocument()

    // Un administrateur ne peut attribuer que des rôles inférieurs au sien.
    const choix = screen.getByLabelText('Rôle de Yao Brou')
    const options = within(choix)
      .getAllByRole('option')
      .map((option) => option.textContent)
    expect(options).toEqual(['Modérateur', 'Membre'])
  })

  it('change le rôle d’un membre', async () => {
    simulerMembres()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.patch(api('/communities/club-du-jeudi/members/m-1'), async ({ request }) => {
        corps = await request.json()

        return HttpResponse.json({
          data: unMembre({ role: { code: 'moderateur', libelle: 'Modérateur', niveau: 50 } }),
        })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/membres')

    await utilisateur.selectOptions(await screen.findByLabelText('Rôle de Yao Brou'), 'moderateur')

    await waitFor(() => expect(corps).toEqual({ role: 'moderateur' }))
  })

  it('exclut un membre après confirmation, avec un motif facultatif', async () => {
    simulerMembres()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.delete(api('/communities/club-du-jeudi/members/m-1'), async ({ request }) => {
        corps = await request.json()

        return new HttpResponse(null, { status: 204 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/membres')

    await utilisateur.click(await screen.findByRole('button', { name: 'Exclure Yao Brou' }))
    const dialogue = await screen.findByRole('dialog', { name: 'Exclure Yao Brou ?' })
    await utilisateur.type(within(dialogue).getByLabelText(/motif/i), 'Propos déplacés')
    await utilisateur.click(within(dialogue).getByRole('button', { name: 'Exclure' }))

    await waitFor(() => expect(corps).toEqual({ motif: 'Propos déplacés' }))
  })
})
