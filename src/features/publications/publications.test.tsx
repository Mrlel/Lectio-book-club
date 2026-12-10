import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page, simulerSession, uneCommunaute, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'
import type { Commentaire, ContenuSignale, Publication } from '@/types/api'

const unePublication = (surcharges: Partial<Publication> = {}): Publication => ({
  id: 'p-1',
  type: 'discussion',
  contenu: 'Qui a lu Kourouma ?',
  statut: 'publiee',
  epinglee: false,
  appreciation: null,
  progression: null,
  livre: null,
  note: null,
  citation: null,
  auteur: { id: 'u-2', nom: 'Yao Brou', pseudo: 'yao' },
  est_auteur: false,
  reactions: { total: 0, par_type: {}, mienne: null },
  nombre_commentaires: 0,
  en_favori: false,
  moderation: null,
  communaute: null,
  actions: {
    modifier: false,
    supprimer: false,
    moderer: false,
    epingler: false,
    interagir: true,
    signaler: true,
  },
  cree_le: '2026-12-09T10:00:00+00:00',
  modifie: false,
  ...surcharges,
})

const unCommentaire = (surcharges: Partial<Commentaire> = {}): Commentaire => ({
  id: 'c-1',
  parent_id: null,
  contenu: 'Moi, Les Soleils des indépendances.',
  statut: 'publie',
  auteur: { id: 'u-3', nom: 'Aya Koné', pseudo: 'aya' },
  est_auteur: false,
  reactions: { total: 0, par_type: {}, mienne: null },
  actions: { modifier: false, supprimer: false, moderer: false, interagir: true, signaler: true },
  reponses: [],
  cree_le: '2026-12-09T11:00:00+00:00',
  modifie: false,
  ...surcharges,
})

const pageFil = (publications: Publication[]) => ({
  ...page(publications),
  meta: { ...page(publications).meta, en_attente: null },
})

function servirLivres() {
  serveurTest.use(
    mswHttp.get(api('/my-library/choices'), () =>
      HttpResponse.json({
        data: [
          {
            id: 'e-1',
            livre_id: 'l-1',
            titre: 'Les Soleils des indépendances',
            auteurs: ['Ahmadou Kourouma'],
            statut: 'en_cours',
            page_actuelle: 50,
            nombre_pages: 200,
          },
        ],
      }),
    ),
  )
}

describe('Fil public', () => {
  it('publie une discussion et l’affiche dans le fil', async () => {
    simulerSession(unUtilisateur())
    servirLivres()
    let publications = [unePublication()]
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/posts'), () => HttpResponse.json(pageFil(publications))),
      mswHttp.post(api('/posts'), async ({ request }) => {
        corps = await request.json()
        const nouvelle = unePublication({
          id: 'p-2',
          contenu: 'Je commence Climbié.',
          auteur: { id: 'u-1', nom: 'Moi', pseudo: 'moi' },
          est_auteur: true,
        })
        publications = [nouvelle, ...publications]
        return HttpResponse.json({ data: nouvelle }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/fil')

    expect(await screen.findByText('Qui a lu Kourouma ?')).toBeInTheDocument()
    await utilisateur.click(await screen.findByRole('button', { name: 'Nouvelle publication' }))
    await utilisateur.type(screen.getByLabelText('Votre texte'), 'Je commence Climbié.')
    await utilisateur.click(screen.getByRole('button', { name: 'Publier' }))

    expect(await screen.findByText('Je commence Climbié.')).toBeInTheDocument()
    expect(corps).toEqual({
      type: 'discussion',
      contenu: 'Je commence Climbié.',
      livre_id: null,
      note_lecture_id: null,
      citation_id: null,
      appreciation: null,
    })
    expect(screen.getByLabelText('Votre texte')).toHaveValue('')
  })

  it('donne un avis noté sur un livre de sa bibliothèque', async () => {
    simulerSession(unUtilisateur())
    servirLivres()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/posts'), () => HttpResponse.json(pageFil([]))),
      mswHttp.post(api('/posts'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({ data: unePublication({ type: 'avis' }) }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/fil')

    await utilisateur.click(await screen.findByRole('button', { name: 'Nouvelle publication' }))
    await utilisateur.click(screen.getByRole('radio', { name: 'Avis' }))
    await utilisateur.selectOptions(screen.getByLabelText('Livre'), 'l-1')
    await utilisateur.click(screen.getByRole('radio', { name: '4 sur 5' }))
    await utilisateur.type(screen.getByLabelText('Votre texte'), 'Une langue inventive.')
    await utilisateur.click(screen.getByRole('button', { name: 'Publier' }))

    await waitFor(() =>
      expect(corps).toMatchObject({ type: 'avis', livre_id: 'l-1', appreciation: 4 }),
    )
  })

  it('pré-remplit une progression avec la page atteinte', async () => {
    simulerSession(unUtilisateur())
    servirLivres()
    serveurTest.use(mswHttp.get(api('/posts'), () => HttpResponse.json(pageFil([]))))
    const utilisateur = userEvent.setup()
    rendreApplication('/fil')

    await utilisateur.click(await screen.findByRole('button', { name: 'Nouvelle publication' }))
    await utilisateur.click(screen.getByRole('radio', { name: 'Progression' }))
    await utilisateur.selectOptions(screen.getByLabelText('Livre'), 'l-1')

    expect(screen.getByLabelText('Votre texte')).toHaveValue('J’en suis à la page 50 sur 200.')
  })

  it('réagit à une publication et change d’avis', async () => {
    simulerSession(unUtilisateur())
    servirLivres()
    const envois: unknown[] = []
    serveurTest.use(
      mswHttp.get(api('/posts'), () => HttpResponse.json(pageFil([unePublication()]))),
      mswHttp.put(api('/posts/p-1/reaction'), async ({ request }) => {
        envois.push(await request.json())
        return HttpResponse.json({ data: { total: 3, par_type: { jaime: 3 }, mienne: 'jaime' } })
      }),
      mswHttp.delete(api('/posts/p-1/reaction'), () => {
        envois.push('retrait')
        return HttpResponse.json({ data: { total: 2, par_type: { jaime: 2 }, mienne: null } })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/fil')

    const jaime = await screen.findByRole('button', { name: /J’aime/ })
    await utilisateur.click(jaime)
    await waitFor(() => expect(jaime).toHaveAttribute('aria-pressed', 'true'))
    expect(jaime).toHaveTextContent('3')

    await utilisateur.click(jaime)
    await waitFor(() => expect(jaime).toHaveAttribute('aria-pressed', 'false'))
    expect(envois).toEqual([{ type: 'jaime' }, 'retrait'])
  })

  it('signale une publication aux modérateurs', async () => {
    simulerSession(unUtilisateur())
    servirLivres()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/posts'), () => HttpResponse.json(pageFil([unePublication()]))),
      mswHttp.post(api('/posts/p-1/report'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json(
          { message: 'Merci : les modérateurs vont examiner ce contenu.' },
          { status: 201 },
        )
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/fil')

    await utilisateur.click(
      await screen.findByRole('button', { name: 'Plus d’actions sur la publication' }),
    )
    await utilisateur.click(screen.getByRole('menuitem', { name: 'Signaler' }))
    const modale = await screen.findByRole('dialog')
    await utilisateur.click(within(modale).getByLabelText('Contenu inapproprié'))
    await utilisateur.click(within(modale).getByRole('button', { name: 'Signaler' }))

    expect(await within(modale).findByText(/les modérateurs vont examiner/)).toBeInTheDocument()
    expect(corps).toEqual({ motif: 'inapproprie', details: null })
  })
})

describe('Publication et commentaires', () => {
  it('affiche les réponses et ajoute un commentaire', async () => {
    simulerSession(unUtilisateur())
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/posts/p-1'), () =>
        HttpResponse.json({ data: unePublication({ nombre_commentaires: 3 }) }),
      ),
      mswHttp.get(api('/posts/p-1/comments'), () =>
        HttpResponse.json(
          page([
            unCommentaire({
              reponses: [
                unCommentaire({ id: 'c-2', parent_id: 'c-1', contenu: 'Excellent choix.' }),
                unCommentaire({
                  id: 'c-3',
                  parent_id: 'c-1',
                  contenu: null,
                  statut: 'masque',
                }),
              ],
            }),
          ]),
        ),
      ),
      mswHttp.post(api('/posts/p-1/comments'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({ data: unCommentaire({ id: 'c-4' }) }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/fil/p-1')

    expect(await screen.findByText('Excellent choix.')).toBeInTheDocument()
    expect(screen.getByText('Commentaire masqué par la modération.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '3 commentaires' })).toBeInTheDocument()

    await utilisateur.type(screen.getByLabelText('Votre commentaire'), 'Je le relis.')
    await utilisateur.click(screen.getByRole('button', { name: 'Commenter' }))
    await waitFor(() => expect(corps).toEqual({ contenu: 'Je le relis.', parent_id: null }))
  })

  it('présente une publication inaccessible sans dire pourquoi', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/posts/p-9'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
      mswHttp.get(api('/posts/p-9/comments'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
    )
    rendreApplication('/fil/p-9')

    expect(await screen.findByText('Publication introuvable')).toBeInTheDocument()
  })
})

describe('Fil d’une communauté', () => {
  it('permet au modérateur de masquer une publication avec un motif', async () => {
    simulerSession(unUtilisateur())
    servirLivres()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({
          data: uneCommunaute({
            mes_permissions: ['publications.publier', 'publications.moderer'],
          }),
        }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/posts'), () =>
        HttpResponse.json(
          pageFil([
            unePublication({
              actions: { ...unePublication().actions, moderer: true, epingler: true },
            }),
          ]),
        ),
      ),
      mswHttp.post(api('/communities/club-du-jeudi/posts/p-1/hide'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({ data: unePublication({ statut: 'masquee' }) })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/fil')

    const sections = await screen.findByRole('navigation', { name: 'Sections de Club du jeudi' })
    // L'ancienne adresse du fil mène à l'accueil de la communauté.
    await waitFor(() =>
      expect(within(sections).getByRole('link', { name: 'Fil d’actualité' })).toHaveAttribute(
        'aria-current',
        'page',
      ),
    )
    await utilisateur.click(
      await screen.findByRole('button', { name: 'Plus d’actions sur la publication' }),
    )
    await utilisateur.click(screen.getByRole('menuitem', { name: 'Masquer' }))
    const modale = await screen.findByRole('dialog')
    await utilisateur.type(within(modale).getByLabelText(/Motif/), 'Hors sujet')
    await utilisateur.click(within(modale).getByRole('button', { name: 'Masquer' }))

    await waitFor(() => expect(corps).toEqual({ motif: 'Hors sujet' }))
  })

  it('montre les contenus signalés et masque l’un d’eux en une décision', async () => {
    simulerSession(unUtilisateur())
    const signale: ContenuSignale = {
      id: 's-1',
      nombre: 2,
      premier_le: '2026-12-09T10:00:00+00:00',
      motifs: [
        {
          motif: 'spam',
          libelle: 'Spam ou publicité',
          details: null,
          le: '2026-12-09T10:00:00+00:00',
        },
        {
          motif: 'autre',
          libelle: 'Autre raison',
          details: 'Lien suspect',
          le: '2026-12-09T10:05:00+00:00',
        },
      ],
      cible: {
        type: 'publication',
        id: 'p-1',
        existe: true,
        publication_id: 'p-1',
        extrait: 'Achetez mes livres !',
        statut: 'publiee',
        auteur: { id: 'u-2', nom: 'Yao Brou', pseudo: 'yao' },
      },
    }
    let enAttente = [signale]
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute({ mes_permissions: ['signalements.traiter'] }) }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/reports'), () =>
        HttpResponse.json({ data: enAttente }),
      ),
      mswHttp.post(api('/communities/club-du-jeudi/reports/s-1/resolve'), async ({ request }) => {
        corps = await request.json()
        enAttente = []
        return HttpResponse.json({ data: { id: 's-1', statut: 'traite' } })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/communautes/club-du-jeudi/moderation')

    expect(await screen.findByText('Achetez mes livres !')).toBeInTheDocument()
    expect(screen.getByText(/de Yao Brou · 2 signalements/)).toBeInTheDocument()
    expect(screen.getByText(/Lien suspect/)).toBeInTheDocument()

    await utilisateur.click(screen.getByRole('button', { name: 'Masquer le contenu' }))

    expect(await screen.findByText('Aucun signalement en attente.')).toBeInTheDocument()
    expect(corps).toEqual({ decision: 'masquer', motif: null })
  })
})

describe('Favoris', () => {
  it('liste les favoris de tous les espaces, avec leur communauté', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/my-bookmarks'), () =>
        HttpResponse.json(
          page([
            unePublication({
              en_favori: true,
              communaute: { slug: 'club-du-jeudi', nom: 'Club du jeudi' },
              actions: {
                modifier: false,
                supprimer: false,
                moderer: false,
                epingler: false,
                interagir: false,
                signaler: false,
              },
            }),
          ]),
        ),
      ),
    )
    rendreApplication('/favoris')

    expect(await screen.findByText('Qui a lu Kourouma ?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Club du jeudi' })).toHaveAttribute(
      'href',
      '/communautes/club-du-jeudi',
    )
    expect(screen.getByRole('link', { name: 'Commenter' })).toHaveAttribute(
      'href',
      '/communautes/club-du-jeudi/publications/p-1',
    )
  })
})
