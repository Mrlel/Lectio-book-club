import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import {
  api,
  page,
  pageVocabulaire,
  simulerSession,
  unChoixLivre,
  uneSeance,
  unMot,
} from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'
import type { Exercice } from '@/types/api'

const carte: Exercice = {
  mot_vocabulaire_id: 'm-1',
  type_exercice: 'carte_memoire',
  nature_grammaticale: 'adjectif',
  question: { mot: 'opiniâtre' },
  verso: {
    definition: 'Qui persiste avec ténacité dans une idée ou une action.',
    exemple: null,
    synonymes: [],
  },
}

function resultat(reussie: boolean) {
  return {
    data: {
      reussie,
      qualite: reussie ? 4 : 1,
      niveau_avant: 2,
      niveau_apres: reussie ? 3 : 1,
      bonne_reponse: { mot: 'opiniâtre', definition: 'Qui persiste avec ténacité.', exemple: null },
      mot: unMot(),
    },
  }
}

describe('Mon vocabulaire', () => {
  it('liste les mots et filtre par lettre et par statut', async () => {
    simulerSession()
    const requetes: URLSearchParams[] = []
    serveurTest.use(
      mswHttp.get(api('/vocabulary'), ({ request }) => {
        requetes.push(new URL(request.url).searchParams)
        return HttpResponse.json(
          pageVocabulaire(
            [
              unMot(),
              unMot({
                id: 'm-2',
                mot: 'immuable',
                statut: 'maitrise',
                exemple: null,
                livre: null,
                page: null,
              }),
            ],
            { en_apprentissage: 1, maitrise: 1, a_revoir: 1 },
            ['i', 'o'],
          ),
        )
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/vocabulaire')

    expect(await screen.findByRole('heading', { level: 3, name: 'opiniâtre' })).toBeInTheDocument()
    expect(
      screen.getByText('« Il garda une volonté opiniâtre jusqu’au bout. »'),
    ).toBeInTheDocument()
    expect(screen.getByText('Une si longue lettre · p. 61')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mots en B' })).toBeDisabled()

    await utilisateur.click(screen.getByRole('button', { name: 'Mots en I' }))
    await waitFor(() => expect(requetes.at(-1)?.get('lettre')).toBe('i'))
    await utilisateur.click(screen.getByRole('button', { name: 'Maîtrisé 1' }))
    await waitFor(() => expect(requetes.at(-1)?.get('statut')).toBe('maitrise'))
  })

  it('fait réviser le mot du jour en carte mémoire', async () => {
    simulerSession()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/vocabulary'), () =>
        HttpResponse.json(pageVocabulaire([unMot()], { a_revoir: 1 })),
      ),
      mswHttp.get(api('/vocabulary/review/next'), () =>
        HttpResponse.json({ data: [carte], meta: { a_revoir: 1 } }),
      ),
      mswHttp.post(api('/vocabulary/review'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(resultat(true), { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/vocabulaire')

    const exercice = await screen.findByRole('region', { name: 'Exercice 1 sur 1' })
    expect(within(exercice).queryByText(/persiste avec ténacité/)).not.toBeInTheDocument()
    await utilisateur.click(within(exercice).getByRole('button', { name: 'Voir la définition' }))
    expect(within(exercice).getByText(/persiste avec ténacité/)).toBeInTheDocument()
    await utilisateur.click(within(exercice).getByRole('button', { name: 'Je le sais' }))

    expect(await screen.findByText('Série terminée.')).toBeInTheDocument()
    expect(corps).toEqual({ mot_vocabulaire_id: 'm-1', type_exercice: 'carte_memoire', qualite: 4 })
  })
})

describe('Révision', () => {
  it('corrige un choix multiple et dresse le bilan', async () => {
    simulerSession()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/vocabulary/review/next'), ({ request }) => {
        expect(new URL(request.url).searchParams.get('type')).toBe('qcm_mot')
        return HttpResponse.json({
          data: [
            {
              mot_vocabulaire_id: 'm-1',
              type_exercice: 'qcm_mot',
              nature_grammaticale: 'adjectif',
              question: { definition: 'Qui persiste avec ténacité.' },
              choix: [
                { id: 'm-2', texte: 'immuable' },
                { id: 'm-1', texte: 'opiniâtre' },
                { id: 'm-3', texte: 'viatique' },
                { id: 'm-4', texte: 'palabre' },
              ],
            },
          ],
          meta: { a_revoir: 1 },
        })
      }),
      mswHttp.post(api('/vocabulary/review'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(resultat(false), { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/vocabulaire/revision?mode=qcm_mot')

    await utilisateur.click(await screen.findByRole('button', { name: 'immuable' }))
    expect(corps).toEqual({ mot_vocabulaire_id: 'm-1', type_exercice: 'qcm_mot', reponse: 'm-2' })
    expect(await screen.findByText(/Pas tout à fait/)).toBeInTheDocument()
    await utilisateur.click(screen.getByRole('button', { name: 'Terminer' }))

    expect(await screen.findByText('0 / 1')).toBeInTheDocument()
    expect(screen.getByText(/1 mot à retravailler/)).toBeInTheDocument()
  })

  it('envoie le mot écrit', async () => {
    simulerSession()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/vocabulary/review/next'), () =>
        HttpResponse.json({
          data: [
            {
              mot_vocabulaire_id: 'm-1',
              type_exercice: 'saisie_mot',
              nature_grammaticale: 'adjectif',
              question: {
                definition: 'Qui persiste avec ténacité.',
                indice: { premiere_lettre: 'o', longueur: 9 },
              },
            },
          ],
          meta: { a_revoir: 1 },
        }),
      ),
      mswHttp.post(api('/vocabulary/review'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(resultat(true), { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/vocabulaire/revision?mode=saisie_mot')

    await utilisateur.type(
      await screen.findByLabelText(/commence par « o », 9 lettres/),
      'opiniatre',
    )
    await utilisateur.click(screen.getByRole('button', { name: 'Valider' }))

    expect(await screen.findByText('Juste, à l’accent près.')).toBeInTheDocument()
    expect(corps).toEqual({
      mot_vocabulaire_id: 'm-1',
      type_exercice: 'saisie_mot',
      reponse: 'opiniatre',
    })
  })
})

describe('Nouveau mot', () => {
  it('rattache le mot à la séance d’origine et enchaîne', async () => {
    simulerSession()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/my-library/choices'), () => HttpResponse.json({ data: [unChoixLivre()] })),
      mswHttp.get(api('/my-library/e-1/sessions'), () =>
        HttpResponse.json(page([uneSeance({ id: 's-1' })])),
      ),
      mswHttp.post(api('/vocabulary'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: unMot({ mot: 'viatique' }) }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/vocabulaire/nouveau?livre=l-1&seance=s-1')

    expect(await screen.findByLabelText(/Séance/)).toHaveValue('s-1')
    expect(screen.getByLabelText(/Livre d’origine/)).toHaveValue('l-1')
    await utilisateur.type(screen.getByLabelText('Mot'), 'viatique')
    await utilisateur.selectOptions(screen.getByLabelText('Nature'), 'nom')
    await utilisateur.type(screen.getByLabelText('Définition'), 'Ce qui soutient dans une épreuve.')
    await utilisateur.type(screen.getByLabelText(/Synonymes/), 'soutien, réconfort')
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer le mot' }))

    expect(await screen.findByText(/« viatique » ajouté/)).toBeInTheDocument()
    expect(corps).toMatchObject({
      mot: 'viatique',
      nature_grammaticale: 'nom',
      synonymes: ['soutien', 'réconfort'],
      livre_id: 'l-1',
      seance_ids: ['s-1'],
      exemple: null,
    })
    // Formulaire vidé, séance conservée pour le mot suivant.
    expect(screen.getByLabelText('Mot')).toHaveValue('')
    expect(await screen.findByLabelText(/Séance/)).toHaveValue('s-1')
  })
})
