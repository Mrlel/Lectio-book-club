import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http as mswHttp, HttpResponse } from 'msw'
import { api, pageBibliotheque, simulerSession, uneEntree } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

describe('Squelettes et préchargement', () => {
  it('annonce le chargement par un squelette, puis affiche les livres', async () => {
    simulerSession()
    serveurTest.use(
      mswHttp.get(api('/my-library'), async () => {
        await delay(50)
        return HttpResponse.json(pageBibliotheque([uneEntree()]))
      }),
    )
    rendreApplication('/bibliotheque')

    expect(await screen.findByText('Chargement des livres…')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: uneEntree().livre.titre }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Chargement des livres…')).not.toBeInTheDocument()
  })

  it('précharge la fiche d’un livre au survol de sa carte', async () => {
    simulerSession()
    let demandes = 0
    serveurTest.use(
      mswHttp.get(api('/my-library'), () => HttpResponse.json(pageBibliotheque([uneEntree()]))),
      mswHttp.get(api('/my-library/e-1'), () => {
        demandes++
        return HttpResponse.json({ data: uneEntree() })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque')

    await utilisateur.hover(await screen.findByRole('link', { name: uneEntree().livre.titre }))
    await waitFor(() => expect(demandes).toBe(1))

    await utilisateur.click(screen.getByRole('link', { name: uneEntree().livre.titre }))
    expect(
      await screen.findByRole('heading', { level: 1, name: uneEntree().livre.titre }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Chargement du livre…')).not.toBeInTheDocument()
    expect(demandes).toBe(1)
  })
})
