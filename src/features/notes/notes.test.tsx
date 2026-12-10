import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import {
  api,
  page,
  simulerSession,
  unChoixLivre,
  uneCitation,
  uneCommunaute,
  uneEntree,
  uneNote,
} from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

describe('Mes notes', () => {
  it('affiche les notes en Markdown restreint, sans HTML brut', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/reading-notes'), () =>
        HttpResponse.json(
          page([
            uneNote(),
            uneNote({
              id: 'n-2',
              type: 'question',
              page: 41,
              contenu: 'Une <img src=x onerror="alert(1)"> <script>alert(2)</script>question ?',
            }),
          ]),
        ),
      ),
    )
    rendreApplication('/notes')

    const surligne = await screen.findByText('un lieu où l’on peut tout dire')
    expect(surligne.tagName).toBe('MARK')
    expect(screen.getByText('Question', { selector: 'article span' })).toBeInTheDocument()
    expect(document.querySelector('main img, main script')).toBeNull()
    expect(screen.getByRole('link', { name: 'Modifier la note de la page 58' })).toHaveAttribute(
      'href',
      '/notes/n-1/modifier',
    )
  })

  it('transmet la catégorie et la recherche à l’API', async () => {
    simulerSession()
    const requetes: URLSearchParams[] = []
    serveurTest.use(
      mswHttp.get(api('/reading-notes'), ({ request }) => {
        requetes.push(new URL(request.url).searchParams)
        return HttpResponse.json(page([uneNote()]))
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/notes')

    await screen.findByText('un lieu où l’on peut tout dire')
    await utilisateur.selectOptions(screen.getByLabelText('Catégorie'), 'critique')
    await waitFor(() => expect(requetes.at(-1)?.get('type')).toBe('critique'))
    expect(routeur.state.location.search).toContain('type=critique')

    await utilisateur.type(screen.getByLabelText('Rechercher dans mes notes'), 'amitié')
    await waitFor(() => expect(requetes.at(-1)?.get('q')).toBe('amitié'))
  })

  it('montre les citations dans leur onglet', async () => {
    simulerSession()
    serveurTest.use(mswHttp.get(api('/quotes'), () => HttpResponse.json(page([uneCitation()]))))
    rendreApplication('/notes?onglet=citations')

    expect(await screen.findByText(/Le bonheur n’est pas un dû/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Citations/ })).toHaveAttribute('aria-current', 'page')
  })
})

describe('Nouvelle note', () => {
  it('enregistre une note privée sur le livre choisi', async () => {
    simulerSession()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/my-library/choices'), () => HttpResponse.json({ data: [unChoixLivre()] })),
      mswHttp.post(api('/reading-notes'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: uneNote() }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/notes/nouvelle')

    // « Un cercle » est indisponible tant que je ne suis membre d'aucune communauté.
    expect(await screen.findByRole('radio', { name: 'Un cercle' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: 'Privée' })).toBeChecked()

    await utilisateur.selectOptions(await screen.findByLabelText('Livre'), 'l-1')
    await utilisateur.selectOptions(screen.getByLabelText('Catégorie'), 'question')
    await utilisateur.type(screen.getByLabelText('Page'), '41')
    await utilisateur.type(screen.getByLabelText('Votre note'), 'Pourquoi ce silence ?')
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer la note' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/notes'))
    expect(corps).toMatchObject({
      livre_id: 'l-1',
      type: 'question',
      page: 41,
      contenu: 'Pourquoi ce silence ?',
      visibilite: 'privee',
      communaute_id: null,
    })
  })

  it('partage une citation avec un cercle et laisse l’attribution au serveur', async () => {
    simulerSession()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/my-communities'), () =>
        HttpResponse.json({ data: [uneCommunaute({ id: 'c-1', nom: 'Club du jeudi' })] }),
      ),
      mswHttp.get(api('/my-library/choices'), () => HttpResponse.json({ data: [unChoixLivre()] })),
      mswHttp.post(api('/quotes'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: uneCitation() }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/notes/nouvelle?nature=citation&livre=l-1')

    expect(await screen.findByLabelText('Livre')).toHaveValue('l-1')
    await utilisateur.type(screen.getByLabelText('Citation'), 'Le bonheur n’est pas un dû.')
    await utilisateur.click(await screen.findByRole('radio', { name: 'Un cercle' }))
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer la citation' }))

    await waitFor(() => expect(routeur.state.location.search).toBe('?onglet=citations'))
    expect(corps).toMatchObject({
      livre_id: 'l-1',
      texte: 'Le bonheur n’est pas un dû.',
      attribution: null,
      visibilite: 'communaute',
      communaute_id: 'c-1',
    })
  })
})

describe('Notes sur la fiche du livre', () => {
  it('liste les notes du livre et en ajoute une depuis le formulaire latéral', async () => {
    simulerSession()
    const requetes: URLSearchParams[] = []
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.get(api('/my-library/e-1'), () =>
        HttpResponse.json({ data: uneEntree({ nombre_notes: 1, nombre_citations: 0 }) }),
      ),
      mswHttp.get(api('/reading-notes'), ({ request }) => {
        requetes.push(new URL(request.url).searchParams)
        return HttpResponse.json(page([uneNote()]))
      }),
      mswHttp.post(api('/reading-notes'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: uneNote() }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1')

    expect(await screen.findByText('un lieu où l’on peut tout dire')).toBeInTheDocument()
    expect(requetes[0]?.get('livre')).toBe('l-1')
    expect(screen.getByRole('link', { name: 'Notes 1' })).toHaveAttribute('aria-current', 'page')

    const formulaire = screen.getByRole('complementary')
    await utilisateur.type(within(formulaire).getByLabelText('Votre note'), 'Une **idée** forte.')
    await utilisateur.click(within(formulaire).getByRole('button', { name: 'Enregistrer la note' }))

    await waitFor(() =>
      expect(corps).toMatchObject({ livre_id: 'l-1', contenu: 'Une **idée** forte.' }),
    )
    // Le formulaire se vide pour la note suivante.
    await waitFor(() => expect(within(formulaire).getByLabelText('Votre note')).toHaveValue(''))
  })
})

describe('Aide des pages Notes et Carnets', () => {
  it('explique la différence entre note et carnet, et se ferme avec Échap', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/reading-notes'), () => HttpResponse.json(page([]))),
      mswHttp.get(api('/quotes'), () => HttpResponse.json(page([]))),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/notes')

    const bouton = await screen.findByRole('button', { name: 'À quoi servent les notes ?' })
    await utilisateur.click(bouton)
    const bulle = screen.getByRole('region', { name: 'Note ou carnet ?' })
    expect(bulle).toHaveTextContent('ce que vous retenez')
    expect(within(bulle).getByRole('link', { name: 'carnet' })).toHaveAttribute('href', '/carnets')

    await utilisateur.keyboard('{Escape}')
    expect(screen.queryByRole('region', { name: 'Note ou carnet ?' })).not.toBeInTheDocument()
    expect(bouton).toHaveFocus()
  })
})
