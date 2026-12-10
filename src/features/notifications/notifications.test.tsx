import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page, simulerSession, uneCommunaute, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'
import type { InvitationRecue, NotificationLectio } from '@/types/api'

const uneNotification = (surcharges: Partial<NotificationLectio> = {}): NotificationLectio => ({
  id: 'n-1',
  type: 'commentaire',
  lue: false,
  cree_le: '2026-12-09T10:00:00+00:00',
  donnees: {
    communaute_id: null,
    communaute: null,
    publication_id: 'p-1',
    extrait: 'Qui a lu Kourouma ?',
    acteurs: ['Aya Koné', 'Awa Diallo'],
    nombre: 2,
  },
  ...surcharges,
})

const pageNotifications = (notifications: NotificationLectio[]) => ({
  ...page(notifications),
  meta: { ...page(notifications).meta, non_lues: notifications.filter((n) => !n.lue).length },
})

const uneInvitation: InvitationRecue = {
  id: 'i-1',
  communaute: {
    slug: 'club-du-jeudi',
    nom: 'Club du jeudi',
    description: null,
    nombre_membres: 12,
  },
  invite_par: 'Awa Diallo',
  expire_le: '2027-01-08T10:00:00+00:00',
  cree_le: '2026-12-09T10:00:00+00:00',
}

describe('Notifications', () => {
  it('annonce les non lues sur la cloche et regroupe les commentaires', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/notifications/unread-count'), () =>
        HttpResponse.json({ data: { non_lues: 3 } }),
      ),
      mswHttp.get(api('/notifications'), () =>
        HttpResponse.json(pageNotifications([uneNotification()])),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/tableau-de-bord')

    const cloches = await screen.findAllByRole('link', { name: 'Notifications, 3 non lues' })
    await utilisateur.click(cloches[0]!)

    expect(
      await screen.findByText(
        '2 nouveaux commentaires sur votre publication « Qui a lu Kourouma ? », de Aya Koné et Awa Diallo',
      ),
    ).toBeInTheDocument()
  })

  it('ouvre la publication et marque la notification comme lue', async () => {
    simulerSession(unUtilisateur())
    const lues: string[] = []
    serveurTest.use(
      mswHttp.get(api('/notifications'), () =>
        HttpResponse.json(
          pageNotifications([
            uneNotification({
              type: 'reaction',
              donnees: { ...uneNotification().donnees, acteurs: ['Aya Koné'], nombre: 1 },
            }),
          ]),
        ),
      ),
      mswHttp.post(api('/notifications/:id/read'), ({ params }) => {
        lues.push(String(params.id))
        return HttpResponse.json({ data: uneNotification({ lue: true }) })
      }),
      mswHttp.get(api('/posts/p-1'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
      mswHttp.get(api('/posts/p-1/comments'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/notifications')

    await utilisateur.click(
      await screen.findByRole('button', {
        name: /Aya Koné a réagi à votre publication « Qui a lu Kourouma \? »/,
      }),
    )

    expect(await screen.findByText('Publication introuvable')).toBeInTheDocument()
    expect(lues).toEqual(['n-1'])
  })

  it('accepte une invitation depuis sa notification', async () => {
    simulerSession(unUtilisateur())
    let acceptee = false
    serveurTest.use(
      mswHttp.get(api('/notifications'), () =>
        HttpResponse.json(
          pageNotifications([
            uneNotification({
              type: 'invitation',
              donnees: {
                communaute_id: 'c-1',
                communaute: { slug: 'club-du-jeudi', nom: 'Club du jeudi' },
                invitation_id: 'i-1',
                acteurs: ['Awa Diallo'],
                nombre: 1,
              },
            }),
          ]),
        ),
      ),
      mswHttp.get(api('/my-invitations'), () =>
        HttpResponse.json({ data: acceptee ? [] : [uneInvitation] }),
      ),
      mswHttp.post(api('/my-invitations/i-1/accept'), () => {
        acceptee = true
        return HttpResponse.json({ data: { slug: 'club-du-jeudi', nom: 'Club du jeudi' } })
      }),
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute() }),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/notifications')

    expect(
      await screen.findByText('Awa Diallo vous invite à rejoindre Club du jeudi'),
    ).toBeInTheDocument()
    await utilisateur.click(await screen.findByRole('button', { name: 'Rejoindre' }))

    await waitFor(() => expect(acceptee).toBe(true))
    expect(await screen.findByRole('heading', { name: 'Club du jeudi' })).toBeInTheDocument()
  })

  it('marque tout comme lu', async () => {
    simulerSession(unUtilisateur())
    let toutLu = false
    serveurTest.use(
      mswHttp.get(api('/notifications'), () =>
        HttpResponse.json(pageNotifications([uneNotification({ lue: toutLu })])),
      ),
      mswHttp.post(api('/notifications/read-all'), () => {
        toutLu = true
        return HttpResponse.json({ data: { non_lues: 0 } })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/notifications')

    await utilisateur.click(await screen.findByRole('button', { name: 'Tout marquer comme lu' }))

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Tout marquer comme lu' }),
      ).not.toBeInTheDocument(),
    )
    expect(toutLu).toBe(true)
  })

  it('rappelle un objectif en retard', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/notifications'), () =>
        HttpResponse.json(
          pageNotifications([
            uneNotification({
              type: 'rappel_objectif',
              donnees: {
                communaute_id: null,
                objectif_id: 'o-1',
                type: 'minutes',
                periode: 'jour',
                valeur: 5,
                cible: 20,
                reste: 15,
                acteurs: [],
                nombre: 1,
              },
            }),
          ]),
        ),
      ),
    )
    rendreApplication('/notifications')

    expect(
      await screen.findByText('Rappel : encore 15 min pour tenir « 20 minutes par jour »'),
    ).toBeInTheDocument()
  })
})

describe('Invitations directes', () => {
  it('invite un lecteur par son pseudo et affiche le refus du serveur', async () => {
    simulerSession(unUtilisateur())
    const pseudos: unknown[] = []
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute({ peut_inviter: true }) }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/invitations'), () => HttpResponse.json(page([]))),
      mswHttp.post(api('/communities/club-du-jeudi/invitations/direct'), async ({ request }) => {
        const corps = (await request.json()) as { pseudo: string }
        pseudos.push(corps.pseudo)
        if (corps.pseudo === 'inconnu') {
          return HttpResponse.json(
            {
              message: 'Données invalides.',
              errors: { pseudo: ['Aucun lecteur ne porte ce pseudo.'] },
            },
            { status: 422 },
          )
        }
        return HttpResponse.json({
          data: {
            id: 'i-2',
            libelle: null,
            code_fin: 'AB12',
            etat: 'active',
            utilisations_max: 1,
            nombre_utilisations: 0,
            expire_le: null,
            revoquee_le: null,
            cree_le: '2026-12-09T10:00:00+00:00',
            destinataire: { nom: 'Koffi N’Guessan', pseudo: 'koffi' },
          },
        })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/invitations')

    const champ = await screen.findByLabelText('Son pseudo')
    await utilisateur.type(champ, 'inconnu')
    await utilisateur.click(screen.getByRole('button', { name: 'Inviter' }))
    expect(await screen.findByText('Aucun lecteur ne porte ce pseudo.')).toBeInTheDocument()

    await utilisateur.clear(champ)
    await utilisateur.type(champ, 'koffi')
    await utilisateur.click(screen.getByRole('button', { name: 'Inviter' }))
    expect(await screen.findByText('Invitation envoyée à Koffi N’Guessan.')).toBeInTheDocument()
    expect(pseudos).toEqual(['inconnu', 'koffi'])
  })

  it('montre les invitations reçues dans « Mes communautés » et permet de décliner', async () => {
    simulerSession(unUtilisateur())
    let declinee = false
    serveurTest.use(
      mswHttp.get(api('/my-invitations'), () =>
        HttpResponse.json({ data: declinee ? [] : [uneInvitation] }),
      ),
      mswHttp.post(api('/my-invitations/i-1/decline'), () => {
        declinee = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes')

    const section = await screen.findByRole('region', { name: 'Invitations reçues' })
    expect(within(section).getByText('Invitation de Awa Diallo · 12 membres')).toBeInTheDocument()
    await utilisateur.click(within(section).getByRole('button', { name: 'Décliner' }))

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Invitations reçues' })).not.toBeInTheDocument(),
    )
  })
})
