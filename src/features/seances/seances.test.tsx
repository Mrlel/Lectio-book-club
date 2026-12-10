import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page, simulerSession, unCarnet, unChoixLivre, uneSeance } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

function simulerChoix({ carnets = [unCarnet()], livres = [unChoixLivre()] } = {}) {
  serveurTest.use(
    mswHttp.get(api('/notebooks'), () => HttpResponse.json({ data: carnets })),
    mswHttp.get(api('/my-library/choices'), () => HttpResponse.json({ data: livres })),
  )
}

describe('Nouvelle séance', () => {
  it('déduit pages lues et durée, puis enregistre la séance dans le carnet', async () => {
    simulerSession()
    simulerChoix()
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.post(api('/notebooks/k-1/sessions'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: uneSeance() }, { status: 201 })
      }),
      mswHttp.get(api('/notebooks/k-1'), () => HttpResponse.json({ data: unCarnet() })),
      mswHttp.get(api('/notebooks/k-1/sessions'), () => HttpResponse.json(page([uneSeance()]))),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/seances/nouvelle?carnet=k-1')

    // La page de début reprend la page actuelle du livre.
    expect(await screen.findByLabelText(/Page de début/)).toHaveValue(42)
    await utilisateur.type(screen.getByLabelText(/Page de fin/), '78')
    await utilisateur.type(screen.getByLabelText(/^Début/), '20:30')
    await utilisateur.type(screen.getByLabelText(/^Fin/), '21:15')
    expect(screen.getByText('36')).toBeInTheDocument()
    expect(screen.getByText('45 min')).toBeInTheDocument()
    await utilisateur.click(screen.getByRole('button', { name: 'Ému' }))
    expect(screen.getByRole('button', { name: 'Ému' })).toHaveAttribute('aria-pressed', 'true')
    await utilisateur.type(
      screen.getByLabelText(/Résumé de la séance/),
      'Une lettre bouleversante.',
    )
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer la séance' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/carnets/k-1'))
    expect(corps).toMatchObject({
      livre_bibliotheque_id: 'e-1',
      heure_debut: '20:30',
      heure_fin: '21:15',
      page_debut: 42,
      page_fin: 78,
      pages_lues: null,
      duree_minutes: null,
      resume: 'Une lettre bouleversante.',
      ressenti: 'Ému',
      livre_termine: false,
    })
  })

  it('coche « J’ai terminé ce livre » quand la dernière page est atteinte', async () => {
    simulerSession()
    simulerChoix()
    const utilisateur = userEvent.setup()
    rendreApplication('/seances/nouvelle?carnet=k-1')

    const termine = await screen.findByRole('checkbox', { name: /J’ai terminé ce livre/ })
    await utilisateur.type(screen.getByLabelText(/Page de fin/), '120')
    expect(termine).not.toBeChecked()
    await utilisateur.clear(screen.getByLabelText(/Page de fin/))
    await utilisateur.type(screen.getByLabelText(/Page de fin/), '165')
    expect(termine).toBeChecked()
  })

  it('exige les pages et la durée lorsqu’elles ne peuvent être déduites', async () => {
    simulerSession()
    simulerChoix()
    let envoye = false
    serveurTest.use(
      mswHttp.post(api('/notebooks/k-1/sessions'), () => {
        envoye = true
        return HttpResponse.json({ data: uneSeance() }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/seances/nouvelle')

    await utilisateur.clear(await screen.findByLabelText(/Page de début/))
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer la séance' }))

    expect(
      await screen.findByText('Indiquez les pages de début et de fin, ou le nombre de pages lues.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Indiquez la durée, ou les heures de début et de fin.'),
    ).toBeInTheDocument()
    expect(envoye).toBe(false)
  })

  it('remplit la durée avec le chronomètre', async () => {
    simulerSession()
    simulerChoix()
    const horloge = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    const utilisateur = userEvent.setup()
    rendreApplication('/seances/nouvelle')

    await utilisateur.click(await screen.findByRole('button', { name: 'Démarrer' }))
    horloge.mockReturnValue(1_000_000 + 30 * 60_000)
    await utilisateur.click(screen.getByRole('button', { name: 'Mettre en pause' }))

    expect(screen.getByLabelText(/Durée \(min\)/)).toHaveValue(30)
    expect(screen.getByRole('timer')).toHaveTextContent('30:00')
    horloge.mockRestore()
  })

  it('invite à créer un carnet lorsqu’il n’y en a aucun', async () => {
    simulerSession()
    simulerChoix({ carnets: [] })
    rendreApplication('/seances/nouvelle')

    expect(await screen.findByText('Créez d’abord un carnet')).toBeInTheDocument()
  })
})

describe('Séances d’un carnet', () => {
  it('liste les séances avec les totaux du carnet', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/notebooks/k-1'), () =>
        HttpResponse.json({
          data: unCarnet({ statistiques: { seances: 2, pages: 60, minutes: 75 } }),
        }),
      ),
      mswHttp.get(api('/notebooks/k-1/sessions'), () =>
        HttpResponse.json(
          page([uneSeance(), uneSeance({ id: 's-2', date_lecture: '2026-12-01' })]),
        ),
      ),
    )
    rendreApplication('/carnets/k-1')

    const section = await screen.findByRole('region', { name: 'Séances' })
    expect(within(section).getByText('2 séances · 60 pages · 1 h 15')).toBeInTheDocument()
    expect(
      await within(section).findByText('Mardi 8 décembre 2026', { exact: false }),
    ).toBeInTheDocument()
    expect(within(section).getAllByText(/p\. 42 → 78 · 36 pages · 45 min/)).toHaveLength(2)
    expect(within(section).getByRole('link', { name: 'Nouvelle séance' })).toHaveAttribute(
      'href',
      '/seances/nouvelle?carnet=k-1',
    )
    expect(within(section).getAllByRole('link', { name: /Modifier la séance/ })[0]).toHaveAttribute(
      'href',
      '/seances/s-1/modifier',
    )
  })

  it('ne propose ni ajout ni modification dans un carnet partagé par un autre', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/notebooks/k-1'), () =>
        HttpResponse.json({
          data: unCarnet({
            est_auteur: false,
            communaute: { id: 'c-1', slug: 'club-du-jeudi', nom: 'Club du jeudi' },
            auteur: { id: 'u-2', nom: 'Yao Brou', pseudo: 'yao' },
          }),
        }),
      ),
      mswHttp.get(api('/notebooks/k-1/sessions'), () =>
        HttpResponse.json(
          page([
            uneSeance({ est_auteur: false, livre: { ...uneSeance().livre, entree_id: undefined } }),
          ]),
        ),
      ),
    )
    rendreApplication('/carnets/k-1')

    const section = await screen.findByRole('region', { name: 'Séances' })
    expect(await within(section).findByText('Une si longue lettre')).toBeInTheDocument()
    expect(
      within(section).queryByRole('link', { name: 'Une si longue lettre' }),
    ).not.toBeInTheDocument()
    expect(within(section).queryByRole('link', { name: 'Nouvelle séance' })).not.toBeInTheDocument()
    expect(
      within(section).queryByRole('link', { name: /Modifier la séance/ }),
    ).not.toBeInTheDocument()
  })
})

describe('Modifier une séance', () => {
  it('supprime la séance après confirmation', async () => {
    simulerSession()
    simulerChoix()
    let supprimee = false
    serveurTest.use(
      mswHttp.get(api('/reading-sessions/s-1'), () => HttpResponse.json({ data: uneSeance() })),
      mswHttp.delete(api('/reading-sessions/s-1'), () => {
        supprimee = true
        return new HttpResponse(null, { status: 204 })
      }),
      mswHttp.get(api('/notebooks/k-1'), () => HttpResponse.json({ data: unCarnet() })),
      mswHttp.get(api('/notebooks/k-1/sessions'), () => HttpResponse.json(page([]))),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/seances/s-1/modifier')

    expect(await screen.findByLabelText(/Page de fin/)).toHaveValue(78)
    await utilisateur.click(screen.getByRole('button', { name: 'Supprimer' }))
    const dialogue = await screen.findByRole('dialog', { name: 'Supprimer cette séance ?' })
    await utilisateur.click(within(dialogue).getByRole('button', { name: 'Supprimer' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/carnets/k-1'))
    expect(supprimee).toBe(true)
  })

  it('présente la séance d’un autre comme introuvable', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/reading-sessions/s-1'), () =>
        HttpResponse.json({ data: uneSeance({ est_auteur: false }) }),
      ),
    )
    rendreApplication('/seances/s-1/modifier')

    expect(await screen.findByText('Séance introuvable')).toBeInTheDocument()
  })
})
