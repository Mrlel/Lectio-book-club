import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, simulerSession, unCarnet, uneCommunaute } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

describe('Mes carnets', () => {
  it('liste les carnets en cours et bascule sur les archivés', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/notebooks'), ({ request }) =>
        new URL(request.url).searchParams.get('archives')
          ? HttpResponse.json({
              data: [
                unCarnet({
                  id: 'k-2',
                  titre: 'Hiver 2025',
                  archive_le: '2026-03-01T10:00:00+00:00',
                }),
              ],
            })
          : HttpResponse.json({ data: [unCarnet()] }),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/carnets')

    expect(await screen.findByRole('link', { name: 'Lectures de l’été' })).toHaveAttribute(
      'href',
      '/carnets/k-1',
    )
    expect(screen.getByText('Privé')).toBeInTheDocument()

    await utilisateur.click(screen.getByRole('link', { name: 'Archivés' }))
    expect(await screen.findByRole('link', { name: 'Hiver 2025' })).toBeInTheDocument()
  })

  it('crée un carnet partagé avec une communauté active', async () => {
    simulerSession()
    let corps: unknown = null
    serveurTest.use(
      mswHttp.get(api('/notebooks'), () => HttpResponse.json({ data: [] })),
      mswHttp.get(api('/my-communities'), () =>
        HttpResponse.json({
          data: [
            { ...uneCommunaute({ id: 'c-1', nom: 'Club du jeudi' }), rejoint_le: '2026-01-01' },
            {
              ...uneCommunaute({ id: 'c-2', nom: 'Club fermé', statut: 'fermee' }),
              rejoint_le: '2026-01-01',
            },
          ],
        }),
      ),
      mswHttp.post(api('/notebooks'), async ({ request }) => {
        corps = await request.json()
        return HttpResponse.json({ data: unCarnet({ id: 'k-9' }) }, { status: 201 })
      }),
      mswHttp.get(api('/notebooks/k-9'), () =>
        HttpResponse.json({ data: unCarnet({ id: 'k-9' }) }),
      ),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/carnets')

    await utilisateur.click(await screen.findByRole('button', { name: 'Créer un carnet' }))
    const dialogue = await screen.findByRole('dialog', { name: 'Nouveau carnet' })
    await utilisateur.type(within(dialogue).getByLabelText('Titre'), 'Lecture commune')
    await utilisateur.click(within(dialogue).getByLabelText('Brique'))
    const partage = within(dialogue).getByLabelText('Partage')
    await waitFor(() =>
      expect(
        within(partage).getByRole('option', { name: 'Partagé avec Club du jeudi' }),
      ).toBeInTheDocument(),
    )
    expect(within(partage).queryByRole('option', { name: /Club fermé/ })).not.toBeInTheDocument()
    await utilisateur.selectOptions(partage, 'c-1')
    await utilisateur.click(within(dialogue).getByRole('button', { name: 'Créer le carnet' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/carnets/k-9'))
    expect(corps).toEqual({
      titre: 'Lecture commune',
      description: null,
      couleur: '#7E3B28',
      communaute_id: 'c-1',
    })
  })
})

describe('Un carnet', () => {
  it('donne à son auteur les actions d’archivage et de suppression', async () => {
    simulerSession()
    let archive = false
    serveurTest.use(
      mswHttp.get(api('/notebooks/k-1'), () => HttpResponse.json({ data: unCarnet() })),
      mswHttp.post(api('/notebooks/k-1/archive'), () => {
        archive = true
        return HttpResponse.json({ data: unCarnet({ archive_le: '2026-12-09T10:00:00+00:00' }) })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/carnets/k-1')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lectures de l’été' }),
    ).toBeInTheDocument()
    await utilisateur.click(screen.getByRole('button', { name: 'Archiver' }))

    expect(await screen.findByText('Carnet archivé')).toBeInTheDocument()
    expect(archive).toBe(true)
    expect(screen.getByRole('button', { name: 'Désarchiver' })).toBeInTheDocument()
  })

  it('présente un carnet partagé en lecture seule à un autre membre', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/notebooks/k-1'), () =>
        HttpResponse.json({
          data: unCarnet({
            est_auteur: false,
            visibilite: 'communaute',
            communaute: { id: 'c-1', slug: 'club-du-jeudi', nom: 'Club du jeudi' },
            auteur: { id: 'u-2', nom: 'Yao Brou', pseudo: 'yao' },
          }),
        }),
      ),
    )
    rendreApplication('/carnets/k-1')

    expect(await screen.findByText(/tenu par Yao Brou/)).toBeInTheDocument()
    expect(
      within(screen.getByText(/Partagé avec/)).getByRole('link', { name: 'Club du jeudi' }),
    ).toHaveAttribute('href', '/communautes/club-du-jeudi')
    expect(screen.queryByRole('button', { name: 'Modifier' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Supprimer' })).not.toBeInTheDocument()
  })

  it('présente un carnet inaccessible comme introuvable', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/notebooks/k-x'), () =>
        HttpResponse.json({ message: 'Ressource introuvable.' }, { status: 404 }),
      ),
    )
    rendreApplication('/carnets/k-x')

    expect(await screen.findByText('Carnet introuvable')).toBeInTheDocument()
  })
})

describe('Carnets d’une communauté', () => {
  it('liste les carnets partagés avec la communauté', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/communities/club-du-jeudi'), () =>
        HttpResponse.json({ data: uneCommunaute() }),
      ),
      mswHttp.get(api('/communities/club-du-jeudi/notebooks'), () =>
        HttpResponse.json({
          data: [
            unCarnet({
              est_auteur: false,
              titre: 'Lecture commune',
              communaute: { id: 'c-1', slug: 'club-du-jeudi', nom: 'Club du jeudi' },
              auteur: { id: 'u-2', nom: 'Yao Brou', pseudo: 'yao' },
            }),
          ],
        }),
      ),
    )
    rendreApplication('/communautes/club-du-jeudi/carnets')

    expect(await screen.findByRole('link', { name: 'Lecture commune' })).toBeInTheDocument()
    expect(screen.getByText('par Yao Brou')).toBeInTheDocument()
    const sections = screen.getByRole('navigation', { name: 'Sections de Club du jeudi' })
    expect(within(sections).getByRole('link', { name: 'Carnets' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
