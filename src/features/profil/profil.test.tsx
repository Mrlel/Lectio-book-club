import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, simulerSession, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

const SESSIONS = [
  {
    id: 'a'.repeat(32),
    adresse_ip: '10.0.0.1',
    navigateur: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0',
    derniere_activite: new Date().toISOString(),
    est_courante: true,
  },
  {
    id: 'b'.repeat(32),
    adresse_ip: '10.0.0.2',
    navigateur:
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36',
    derniere_activite: new Date(Date.now() - 3 * 3600_000).toISOString(),
    est_courante: false,
  },
]

describe('Profil', () => {
  beforeEach(() => {
    simulerSession(unUtilisateur())
    serveurTest.use(
      mswHttp.get(api('/profile/sessions'), () => HttpResponse.json({ data: SESSIONS })),
    )
  })

  it('ajoute une photo de profil, l’affiche, puis la retire', async () => {
    const photo = '/storage/photos/moi.webp'
    const envois: string[] = []
    serveurTest.use(
      mswHttp.post(api('/profile/photo'), async ({ request }) => {
        envois.push(/name="photo"; filename="([^"]+)"/.exec(await request.text())?.[1] ?? '')
        return HttpResponse.json({ data: unUtilisateur({ photo_url: photo }) })
      }),
      mswHttp.delete(api('/profile/photo'), () =>
        HttpResponse.json({ data: unUtilisateur({ photo_url: null }) }),
      ),
    )
    const utilisateur = userEvent.setup()
    const { container } = rendreApplication('/profil')

    await utilisateur.upload(
      await screen.findByLabelText('Choisir une photo de profil'),
      new File(['jpeg'], 'moi.jpg', { type: 'image/jpeg' }),
    )

    expect(await screen.findByRole('button', { name: 'Changer la photo' })).toBeInTheDocument()
    expect(envois).toEqual(['moi.jpg'])
    expect(await screen.findByText('Photo de profil enregistrée.')).toBeInTheDocument()
    expect(container.querySelector(`img[src="${photo}"]`)).not.toBeNull()

    await utilisateur.click(screen.getByRole('button', { name: 'Retirer' }))
    expect(await screen.findByRole('button', { name: 'Ajouter une photo' })).toBeInTheDocument()
    expect(container.querySelector(`img[src="${photo}"]`)).toBeNull()
  })

  it('refuse une photo qui n’est pas une image', async () => {
    const utilisateur = userEvent.setup({ applyAccept: false })
    rendreApplication('/profil')

    await utilisateur.upload(
      await screen.findByLabelText('Choisir une photo de profil'),
      new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('JPEG, PNG ou WebP')
  })

  it('liste les sessions et ferme celle d’un autre appareil', async () => {
    let supprimee = ''
    serveurTest.use(
      mswHttp.delete(api('/profile/sessions/:empreinte'), ({ params }) => {
        supprimee = String(params.empreinte)

        return new HttpResponse(null, { status: 204 })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/profil')

    expect(await screen.findByText('Firefox sur Windows')).toBeInTheDocument()
    expect(screen.getByText('Cet appareil')).toBeInTheDocument()
    expect(screen.getByText('Chrome sur Android')).toBeInTheDocument()

    // Une seule session (l'autre appareil) peut être fermée individuellement.
    const boutons = screen.getAllByRole('button', { name: 'Fermer' })
    expect(boutons).toHaveLength(1)
    await utilisateur.click(boutons[0]!)

    await waitFor(() => expect(supprimee).toBe('b'.repeat(32)))
  })

  it('enregistre le profil et annonce la vérification d’une nouvelle adresse', async () => {
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.patch(api('/profile'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>

        return HttpResponse.json({
          data: unUtilisateur({ email: 'nouvelle@exemple.com', email_verifie: false }),
        })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/profil')

    const champ = await screen.findByLabelText('Adresse e-mail')
    await utilisateur.clear(champ)
    await utilisateur.type(champ, 'nouvelle@exemple.com')
    await utilisateur.click(screen.getByRole('button', { name: 'Enregistrer le profil' }))

    expect(await screen.findByText(/confirmez votre nouvelle adresse/i)).toBeInTheDocument()
    expect(corps).toMatchObject({ email: 'nouvelle@exemple.com', biographie: null })
  })

  it('reporte l’erreur « mot de passe actuel incorrect » sur son champ', async () => {
    serveurTest.use(
      mswHttp.put(api('/auth/user/password'), () =>
        HttpResponse.json(
          {
            message: 'Le mot de passe fourni ne correspond pas à votre mot de passe actuel.',
            errors: {
              current_password: [
                'Le mot de passe fourni ne correspond pas à votre mot de passe actuel.',
              ],
            },
          },
          { status: 422 },
        ),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/profil')

    await utilisateur.type(await screen.findByLabelText('Mot de passe actuel'), 'faux')
    await utilisateur.type(screen.getByLabelText('Nouveau mot de passe'), 'NouveauSecret2026')
    await utilisateur.type(screen.getByLabelText('Confirmation'), 'NouveauSecret2026')
    await utilisateur.click(screen.getByRole('button', { name: 'Changer le mot de passe' }))

    expect(
      await screen.findByText(
        'Le mot de passe fourni ne correspond pas à votre mot de passe actuel.',
      ),
    ).toBeInTheDocument()
  })
})
