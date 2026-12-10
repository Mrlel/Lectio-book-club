import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page, simulerSession, uneCommunaute, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'
import type { CommunautePublique, DemandeAdhesion, Invitation } from '@/types/api'
import { CLE_INVITATION, formaterCode } from './codeInvitation'

const publique = (surcharges: Partial<CommunautePublique> = {}): CommunautePublique => ({
  id: 'c-2',
  slug: 'lecteurs-abidjan',
  nom: 'Lecteurs d’Abidjan',
  description: 'Romans et essais.',
  visibilite: 'publique',
  nombre_membres: 12,
  cree_le: '2026-03-01T10:00:00+00:00',
  est_membre: false,
  mode_adhesion: 'sur_demande',
  ma_demande: null,
  ...surcharges,
})

const uneInvitation = (surcharges: Partial<Invitation> = {}): Invitation => ({
  id: 'i-1',
  libelle: 'Club du jeudi',
  code_fin: 'H9WB',
  etat: 'active',
  utilisations_max: 10,
  nombre_utilisations: 2,
  expire_le: '2026-12-16T10:00:00+00:00',
  revoquee_le: null,
  cree_le: '2026-12-09T10:00:00+00:00',
  auteur: { nom: 'Awa Diallo' },
  ...surcharges,
})

describe('Code d’invitation', () => {
  it('met en forme la saisie', () => {
    expect(formaterCode('k7qm 2xrd-h9wb')).toBe('K7QM-2XRD-H9WB')
    expect(formaterCode('k7qm2x')).toBe('K7QM-2X')
    expect(formaterCode('K7QM-2XRD-H9WB-ZZZZ')).toBe('K7QM-2XRD-H9WB')
  })

  it('rejoint une communauté depuis un lien, sans garder le code dans l’adresse', async () => {
    simulerSession(unUtilisateur())
    const corps: unknown[] = []
    serveurTest.use(
      mswHttp.post(api('/join/preview'), async ({ request }) => {
        corps.push(await request.json())

        return HttpResponse.json({
          data: {
            slug: 'club-du-jeudi',
            nom: 'Club du jeudi',
            description: 'Un jeudi sur deux.',
            visibilite: 'privee',
            nombre_membres: 3,
            est_membre: false,
          },
        })
      }),
      mswHttp.post(api('/join'), async ({ request }) => {
        corps.push(await request.json())

        return HttpResponse.json({ data: { slug: 'club-du-jeudi', nom: 'Club du jeudi' } })
      }),
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute() }),
      ),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/rejoindre#K7QM2XRDH9WB')

    expect(await screen.findByRole('heading', { name: 'Club du jeudi' })).toBeInTheDocument()
    expect(screen.getByLabelText('Code d’invitation')).toHaveValue('K7QM-2XRD-H9WB')
    await waitFor(() => expect(routeur.state.location.hash).toBe(''))

    await utilisateur.click(screen.getByRole('button', { name: 'Rejoindre Club du jeudi' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/communautes/club-du-jeudi'))
    expect(corps).toEqual([{ code: 'K7QM-2XRD-H9WB' }, { code: 'K7QM-2XRD-H9WB' }])
  })

  it('explique qu’un code n’est pas valide', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.post(api('/join/preview'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/rejoindre')

    await utilisateur.type(await screen.findByLabelText('Code d’invitation'), 'aaaabbbbcccc')

    expect(await screen.findByText(/n’est pas valide ou a expiré/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Rejoindre/ })).not.toBeInTheDocument()
  })

  it('garde le code d’un lien ouvert avant la connexion', async () => {
    simulerSession(null)
    const { routeur } = rendreApplication('/rejoindre#K7QM2XRDH9WB')

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/connexion'))
    expect(routeur.state.location.search).toBe('?retour=%2Frejoindre')
    expect(sessionStorage.getItem(CLE_INVITATION)).toBe('K7QM2XRDH9WB')
    sessionStorage.clear()
  })
})

describe('Demandes d’adhésion', () => {
  it('envoie une demande depuis la découverte, avec un message', async () => {
    simulerSession(unUtilisateur())
    let corps: unknown = null
    let communaute = publique()
    serveurTest.use(
      mswHttp.get(api('/communities'), () => HttpResponse.json(page([communaute]))),
      mswHttp.post(api('/communities/lecteurs-abidjan/join-requests'), async ({ request }) => {
        corps = await request.json()
        communaute = publique({ ma_demande: { id: 'd-1', cree_le: '2026-12-09T10:00:00+00:00' } })

        return HttpResponse.json({ data: { id: 'd-1', statut: 'en_attente' } }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes?onglet=decouvrir')

    await utilisateur.click(
      await screen.findByRole('button', { name: 'Demander à rejoindre Lecteurs d’Abidjan' }),
    )
    const modale = await screen.findByRole('dialog')
    await utilisateur.type(within(modale).getByLabelText(/un mot pour vous présenter/i), 'Bonjour')
    await utilisateur.click(within(modale).getByRole('button', { name: 'Envoyer la demande' }))

    expect(await screen.findByText('Demande envoyée')).toBeInTheDocument()
    expect(corps).toEqual({ message: 'Bonjour' })
    expect(
      screen.getByRole('button', { name: 'Annuler ma demande pour Lecteurs d’Abidjan' }),
    ).toBeInTheDocument()
  })

  it('indique les communautés qui n’accueillent que sur invitation', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/communities'), () =>
        HttpResponse.json(page([publique({ mode_adhesion: 'sur_invitation' })])),
      ),
    )
    rendreApplication('/communautes?onglet=decouvrir')

    expect(await screen.findByText('Sur invitation')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /demander à rejoindre/i })).not.toBeInTheDocument()
  })

  it('fait accepter une demande par un responsable', async () => {
    simulerSession(unUtilisateur())
    const demande: DemandeAdhesion = {
      id: 'd-1',
      statut: 'en_attente',
      message: 'Je lis Ahmadou Kourouma.',
      motif_refus: null,
      cree_le: '2026-12-08T10:00:00+00:00',
      traitee_le: null,
      utilisateur: { id: 'u-3', nom: 'Aya Koné', pseudo: 'aya' },
    }
    let enAttente = [demande]
    const communaute = uneCommunaute({
      mes_permissions: ['membres.voir', 'membres.gerer_demandes'],
      demandes_en_attente: 1,
      mon_role: { code: 'administrateur', libelle: 'Administrateur' },
    })
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: { ...communaute, demandes_en_attente: enAttente.length } }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/join-requests'), () =>
        HttpResponse.json(page(enAttente)),
      ),
      mswHttp.post(api('/communities/club-du-jeudi/join-requests/d-1/accept'), () => {
        enAttente = []

        return HttpResponse.json({ data: {} })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/demandes')

    expect(await screen.findByRole('link', { name: 'Demandes (1)' })).toBeInTheDocument()
    expect(await screen.findByText('Je lis Ahmadou Kourouma.')).toBeInTheDocument()
    await utilisateur.click(screen.getByRole('button', { name: 'Accepter Aya Koné' }))

    expect(await screen.findByText('Aucune demande en attente')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Demandes' })).toBeInTheDocument()
  })
})

describe('Invitations', () => {
  it('crée une invitation et montre son code une seule fois', async () => {
    simulerSession(unUtilisateur())
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute({ peut_inviter: true }) }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/invitations'), () =>
        HttpResponse.json(page([uneInvitation()])),
      ),
      mswHttp.post(api('/communities/club-du-jeudi/invitations'), async ({ request }) => {
        corps = await request.json()

        return HttpResponse.json(
          {
            data: uneInvitation({ id: 'i-2', libelle: null }),
            code: 'K7QM-2XRD-H9WB',
            lien: 'http://localhost:5173/rejoindre#K7QM-2XRD-H9WB',
          },
          { status: 201 },
        )
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/invitations')

    expect(await screen.findByText(/2 \/ 10 utilisations/)).toBeInTheDocument()
    await utilisateur.selectOptions(screen.getByLabelText('Pour'), '1')
    await utilisateur.click(screen.getByRole('button', { name: 'Créer le lien d’invitation' }))

    expect(await screen.findByText('K7QM-2XRD-H9WB')).toBeInTheDocument()
    expect(corps).toEqual({ libelle: null, duree_jours: 7, utilisations_max: 1 })

    await utilisateur.click(screen.getByRole('button', { name: 'J’ai copié l’invitation' }))
    expect(screen.queryByText('K7QM-2XRD-H9WB')).not.toBeInTheDocument()
  })

  it('révoque une invitation après confirmation', async () => {
    simulerSession(unUtilisateur())
    let revoquee = false
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute({ peut_inviter: true }) }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/invitations'), () =>
        HttpResponse.json(page(revoquee ? [] : [uneInvitation()])),
      ),
      mswHttp.delete(api('/communities/club-du-jeudi/invitations/i-1'), () => {
        revoquee = true

        return HttpResponse.json({ data: uneInvitation({ etat: 'revoquee' }) })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/invitations')

    await utilisateur.click(await screen.findByRole('button', { name: 'Révoquer Club du jeudi' }))
    await utilisateur.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Révoquer' }),
    )

    expect(await screen.findByText(/aucune invitation active/i)).toBeInTheDocument()
  })
})

describe('Modération', () => {
  it('lève une exclusion et affiche le journal', async () => {
    simulerSession(unUtilisateur())
    let exclus = [
      {
        id: 'm-9',
        utilisateur: { id: 'u-9', nom: 'Koffi Yao', pseudo: 'koffi' },
        exclu_le: '2026-12-01T10:00:00+00:00',
        motif: 'Propos déplacés',
        exclu_par: { nom: 'Awa Diallo' },
      },
    ]
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({
          data: uneCommunaute({
            mes_permissions: ['membres.exclure', 'communaute.consulter_journal'],
          }),
        }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/excluded-members'), () =>
        HttpResponse.json(page(exclus)),
      ),
      mswHttp.delete(api('/communities/club-du-jeudi/excluded-members/m-9'), () => {
        exclus = []

        return new HttpResponse(null, { status: 204 })
      }),
      mswHttp.get(api('/communities/club-du-jeudi/activity'), () =>
        HttpResponse.json(
          page([
            {
              id: 1,
              action: 'membre.exclu',
              libelle: 'a exclu',
              acteur: { nom: 'Awa Diallo' },
              cible: 'Koffi Yao',
              le: '2026-12-01T10:00:00+00:00',
            },
          ]),
        ),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/moderation')

    expect(await screen.findByText('Motif : Propos déplacés')).toBeInTheDocument()
    expect(await screen.findByText('a exclu')).toBeInTheDocument()

    await utilisateur.click(screen.getByRole('button', { name: 'Lever l’exclusion de Koffi Yao' }))
    await utilisateur.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Lever l’exclusion' }),
    )

    expect(await screen.findByText('Personne n’est exclu de cette communauté.')).toBeInTheDocument()
  })
})
