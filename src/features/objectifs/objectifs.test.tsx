import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, simulerSession, unResume, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'
import type { Objectif, Statistiques } from '@/types/api'

const unObjectif = (surcharges: Partial<Objectif> = {}): Objectif => ({
  id: 'o-1',
  type: 'pages',
  periode: 'semaine',
  valeur_cible: 100,
  date_debut: '2026-12-01',
  date_fin: null,
  actif: true,
  rappel_actif: false,
  termine: false,
  courante: {
    debut: '2026-12-07',
    fin: '2026-12-13',
    valeur: 30,
    cible: 100,
    pourcentage: 30,
    atteint: false,
    atteint_le: null,
    reste: 70,
    jours_restants: 4,
    attendu: 43,
  },
  cree_le: '2026-12-01T10:00:00+00:00',
  ...surcharges,
})

const totaux = (surcharges = {}) => ({
  minutes: 0,
  pages: 0,
  seances: 0,
  jours_lecture: 0,
  livres_termines: 0,
  mots: 0,
  notes: 0,
  ...surcharges,
})

const desStatistiques = (surcharges: Partial<Statistiques> = {}): Statistiques => ({
  periode: 'semaine',
  debut: '2026-12-07',
  fin: '2026-12-13',
  precedente: '2026-12-06',
  suivante: null,
  premiere_lecture: '2026-11-02',
  totaux: totaux({ minutes: 100, pages: 60, seances: 3, jours_lecture: 2, livres_termines: 1 }),
  precedents: totaux({ minutes: 40, pages: 60, seances: 1, jours_lecture: 1 }),
  serie: ['07', '08', '09', '10', '11', '12', '13'].map((jour, index) => ({
    cle: `2026-12-${jour}`,
    minutes: index === 0 ? 55 : index === 2 ? 45 : 0,
    pages: index === 0 ? 30 : index === 2 ? 30 : 0,
    seances: index === 0 ? 2 : index === 2 ? 1 : 0,
  })),
  livres: [
    {
      id: 'e-1',
      livre_id: 'l-1',
      titre: 'Allah n’est pas obligé',
      auteurs: ['Ahmadou Kourouma'],
      couverture_url: null,
      minutes: 100,
      pages: 60,
      seances: 3,
    },
  ],
  termines: [
    {
      id: 'e-1',
      livre_id: 'l-1',
      titre: 'Allah n’est pas obligé',
      auteurs: ['Ahmadou Kourouma'],
      couverture_url: null,
      termine_le: '2026-12-09',
      appreciation: 5,
    },
  ],
  ...surcharges,
})

describe('Mes objectifs', () => {
  it('propose des idées et crée un objectif prérempli', async () => {
    simulerSession(unUtilisateur())
    let objectifs: Objectif[] = []
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/goals'), () => HttpResponse.json({ data: objectifs })),
      mswHttp.post(api('/goals'), async ({ request }) => {
        corps = await request.json()
        objectifs = [unObjectif({ type: 'minutes', periode: 'jour', valeur_cible: 20 })]
        return HttpResponse.json({ data: objectifs[0] }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/objectifs')

    await utilisateur.click(await screen.findByRole('button', { name: '20 minutes par jour' }))
    const modale = await screen.findByRole('dialog', { name: 'Nouvel objectif' })
    expect(within(modale).getByLabelText('Ce que je mesure')).toHaveValue('minutes')
    expect(within(modale).getByText('Soit 20 minutes par jour.')).toBeInTheDocument()
    await utilisateur.click(within(modale).getByRole('button', { name: 'Me fixer cet objectif' }))

    expect(await screen.findByRole('article', { name: '20 minutes par jour' })).toBeInTheDocument()
    expect(corps).toEqual({
      type: 'minutes',
      periode: 'jour',
      valeur_cible: 20,
      date_fin: null,
      rappel_actif: false,
    })
  })

  it('montre où l’on en est et met un objectif en pause', async () => {
    simulerSession(unUtilisateur())
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/goals'), () => HttpResponse.json({ data: [unObjectif()] })),
      mswHttp.patch(api('/goals/o-1'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({ data: unObjectif({ actif: false }) })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/objectifs')

    const carte = await screen.findByRole('article', { name: '100 pages par semaine' })
    expect(within(carte).getByText('À rattraper')).toBeInTheDocument()
    expect(within(carte).getByText(/encore 70, 4 jours restants/)).toBeInTheDocument()
    expect(within(carte).getByRole('progressbar')).toHaveAttribute('value', '30')

    await utilisateur.click(within(carte).getByRole('button', { name: 'Mettre en pause' }))
    await waitFor(() => expect(corps).toEqual({ actif: false }))
  })

  it('affiche le refus d’un doublon sur le bon champ', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/goals'), () => HttpResponse.json({ data: [unObjectif()] })),
      mswHttp.post(api('/goals'), () =>
        HttpResponse.json(
          {
            message: 'Données invalides.',
            errors: { type: ['Vous suivez déjà un objectif de ce type sur cette période.'] },
          },
          { status: 422 },
        ),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/objectifs')

    await utilisateur.click(await screen.findByRole('button', { name: 'Nouvel objectif' }))
    const modale = await screen.findByRole('dialog')
    await utilisateur.click(within(modale).getByRole('button', { name: 'Me fixer cet objectif' }))

    expect(await within(modale).findByText(/déjà un objectif de ce type/)).toBeInTheDocument()
  })

  it('retrace l’historique d’un objectif', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/goals/o-1'), () =>
        HttpResponse.json({
          data: unObjectif({
            historique: [
              { ...unObjectif().courante!, atteint_le: null },
              {
                debut: '2026-11-30',
                fin: '2026-12-06',
                valeur: 120,
                cible: 80,
                pourcentage: 100,
                atteint: true,
                atteint_le: '2026-12-05T18:00:00+00:00',
              },
            ],
          }),
        }),
      ),
    )
    rendreApplication('/objectifs/o-1')

    expect(
      await screen.findByRole('heading', { name: '100 pages par semaine' }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 fois sur 2')).toBeInTheDocument()
    const tableau = screen.getByRole('table', { name: /Historique/ })
    expect(within(tableau).getAllByRole('row')).toHaveLength(3)
    expect(
      within(tableau).getByRole('rowheader', { name: 'semaine du 30 nov. au 6 déc.' }),
    ).toBeInTheDocument()
  })

  it('résume les objectifs sur l’écran « Aujourd’hui »', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/my-summary'), () =>
        HttpResponse.json({ data: unResume({ objectifs: [unObjectif()] }) }),
      ),
    )
    rendreApplication('/tableau-de-bord')

    expect(await screen.findByRole('heading', { name: /Objectifs de/ })).toBeInTheDocument()
    const lien = screen.getByRole('link', { name: /Pages cette semaine/ })
    expect(lien).toHaveAttribute('href', '/objectifs/o-1')
    expect(within(lien).getByText('30 / 100')).toBeInTheDocument()
    expect(within(lien).getByRole('progressbar')).toHaveAttribute('value', '30')
  })
})

describe('Mes statistiques', () => {
  it('résume la semaine et la compare à la précédente', async () => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/statistics/weekly'), () => HttpResponse.json({ data: desStatistiques() })),
    )
    rendreApplication('/statistiques')

    expect(
      await screen.findByRole('heading', { name: 'semaine du 7 déc. au 13 déc.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 h 40')).toBeInTheDocument()
    expect(screen.getByText('+1 h par rapport à la semaine précédente')).toBeInTheDocument()
    // Pages, mots et notes : inchangés.
    expect(screen.getAllByText('Autant que la semaine précédente')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Période suivante' })).toBeDisabled()
    expect(screen.getByRole('region', { name: 'Livres les plus lus' })).toHaveTextContent(
      'Allah n’est pas obligé',
    )
    const tableau = screen.getByRole('table', { name: /Temps de lecture/ })
    expect(
      within(tableau).getByRole('row', { name: /lundi 7 décembre 2026 55 min/ }),
    ).toBeInTheDocument()
  })

  it('remonte dans le temps et passe à l’année', async () => {
    simulerSession(unUtilisateur())
    const demandes: string[] = []
    serveurTest.use(
      mswHttp.get(api('/statistics/:periode'), ({ request, params }) => {
        const date = new URL(request.url).searchParams.get('date')
        demandes.push(`${String(params.periode)} ${date ?? '-'}`)
        if (params.periode === 'yearly') {
          return HttpResponse.json({
            data: desStatistiques({
              periode: 'annee',
              debut: '2026-01-01',
              fin: '2026-12-31',
              totaux: totaux(),
              serie: [],
              livres: [],
              termines: [],
            }),
          })
        }
        return HttpResponse.json({ data: desStatistiques() })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/statistiques')

    await utilisateur.click(await screen.findByRole('button', { name: 'Période précédente' }))
    await waitFor(() => expect(demandes).toContain('weekly 2026-12-06'))

    await utilisateur.click(screen.getByRole('button', { name: 'Année' }))
    expect(await screen.findByText('Rien d’enregistré sur cette période')).toBeInTheDocument()
    expect(demandes.at(-1)).toBe('yearly -')
  })
})
