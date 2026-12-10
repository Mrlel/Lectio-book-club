import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, simulerSession, unUtilisateur } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'

describe('Connexion', () => {
  it('connecte l’utilisateur et le renvoie vers la page demandée', async () => {
    simulerSession(null)
    let corps: unknown = null
    serveurTest.use(
      mswHttp.post(api('/auth/login'), async ({ request }) => {
        corps = await request.json()
        simulerSession(unUtilisateur())

        return HttpResponse.json({ two_factor: false })
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/connexion?retour=%2Fprofil')

    await utilisateur.type(await screen.findByLabelText('Adresse e-mail'), 'aicha@exemple.com')
    await utilisateur.type(screen.getByLabelText('Mot de passe'), 'MotDePasse2026')
    await utilisateur.click(screen.getByRole('button', { name: 'Se connecter' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/profil'))
    expect(corps).toEqual({
      email: 'aicha@exemple.com',
      password: 'MotDePasse2026',
      remember: false,
    })
  })

  it('mène au tableau de bord si la session était déjà ouverte (autre onglet)', async () => {
    simulerSession(null)
    serveurTest.use(
      mswHttp.post(api('/auth/login'), () => {
        simulerSession(unUtilisateur())

        return HttpResponse.json(
          { message: 'Vous êtes déjà connecté.', code: 'deja_connecte' },
          { status: 409 },
        )
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/connexion')

    await utilisateur.type(await screen.findByLabelText('Adresse e-mail'), 'aicha@exemple.com')
    await utilisateur.type(screen.getByLabelText('Mot de passe'), 'MotDePasse2026')
    await utilisateur.click(screen.getByRole('button', { name: 'Se connecter' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/tableau-de-bord'))
    expect(screen.queryByText('Vous êtes déjà connecté.')).not.toBeInTheDocument()
  })

  it('affiche l’erreur renvoyée par le serveur sous le champ concerné', async () => {
    simulerSession(null)
    serveurTest.use(
      mswHttp.post(api('/auth/login'), () =>
        HttpResponse.json(
          {
            message: 'Ces identifiants ne correspondent à aucun compte.',
            errors: { email: ['Ces identifiants ne correspondent à aucun compte.'] },
          },
          { status: 422 },
        ),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/connexion')

    await utilisateur.type(await screen.findByLabelText('Adresse e-mail'), 'aicha@exemple.com')
    await utilisateur.type(screen.getByLabelText('Mot de passe'), 'mauvais')
    await utilisateur.click(screen.getByRole('button', { name: 'Se connecter' }))

    const champ = screen.getByLabelText('Adresse e-mail')
    await waitFor(() => expect(champ).toHaveAttribute('aria-invalid', 'true'))
    expect(champ).toHaveAccessibleDescription('Ces identifiants ne correspondent à aucun compte.')
  })

  it('valide la saisie avant tout envoi', async () => {
    simulerSession(null)
    const utilisateur = userEvent.setup()
    rendreApplication('/connexion')

    await utilisateur.click(await screen.findByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByText('Indiquez votre adresse e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Indiquez votre mot de passe.')).toBeInTheDocument()
  })
})

describe('Inscription', () => {
  it('vérifie la confirmation du mot de passe côté client', async () => {
    simulerSession(null)
    const utilisateur = userEvent.setup()
    rendreApplication('/inscription')

    await utilisateur.type(await screen.findByLabelText('Nom complet'), 'Aïcha Koné')
    await utilisateur.type(screen.getByLabelText('Pseudo'), 'aicha')
    await utilisateur.type(screen.getByLabelText('Adresse e-mail'), 'aicha@exemple.com')
    await utilisateur.type(screen.getByLabelText('Mot de passe'), 'LectureDuSoir2026')
    await utilisateur.type(screen.getByLabelText('Confirmation du mot de passe'), 'Autre2026xxxx')
    await utilisateur.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(
      await screen.findByText('Les deux mots de passe ne correspondent pas.'),
    ).toBeInTheDocument()
  })

  it('crée le compte puis invite à vérifier l’adresse e-mail', async () => {
    simulerSession(null)
    let corps: Record<string, unknown> = {}
    serveurTest.use(
      mswHttp.post(api('/auth/register'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        simulerSession(unUtilisateur({ email_verifie: false }))

        return HttpResponse.json(null, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/inscription')

    await utilisateur.type(await screen.findByLabelText('Nom complet'), 'Aïcha Koné')
    await utilisateur.type(screen.getByLabelText('Pseudo'), 'aicha')
    await utilisateur.type(screen.getByLabelText('Adresse e-mail'), 'aicha@exemple.com')
    await utilisateur.type(screen.getByLabelText('Mot de passe'), 'LectureDuSoir2026')
    await utilisateur.type(
      screen.getByLabelText('Confirmation du mot de passe'),
      'LectureDuSoir2026',
    )
    await utilisateur.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/verifier-email'))
    expect(await screen.findByText('Consultez votre boîte de réception')).toBeInTheDocument()
    expect(corps).toMatchObject({ name: 'Aïcha Koné', pseudo: 'aicha' })
  })
})

describe('Vérification de l’adresse e-mail', () => {
  it('valide le lien signé reçu par e-mail', async () => {
    simulerSession(unUtilisateur({ email_verifie: false }))
    let urlAppelee = ''
    serveurTest.use(
      mswHttp.get(api('/auth/email/verify/u-1/abc123'), ({ request }) => {
        urlAppelee = request.url
        simulerSession(unUtilisateur({ email_verifie: true }))

        return new HttpResponse(null, { status: 204 })
      }),
    )
    rendreApplication('/verifier-email?id=u-1&hash=abc123&expires=1999999999&signature=sig')

    expect(await screen.findByText('Adresse confirmée')).toBeInTheDocument()
    expect(new URL(urlAppelee).searchParams.get('signature')).toBe('sig')
  })

  it('signale un lien expiré et propose d’en recevoir un nouveau', async () => {
    simulerSession(unUtilisateur({ email_verifie: false }))
    serveurTest.use(
      mswHttp.get(api('/auth/email/verify/u-1/abc123'), () =>
        HttpResponse.json({ message: 'Lien invalide.' }, { status: 403 }),
      ),
    )
    rendreApplication('/verifier-email?id=u-1&hash=abc123&expires=1&signature=sig')

    expect(await screen.findByText('Ce lien n’est pas valide')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Renvoyer l’e-mail' })).toBeInTheDocument()
  })
})

describe('Mot de passe oublié', () => {
  it('affiche le message neutre du serveur', async () => {
    simulerSession(null)
    serveurTest.use(
      mswHttp.post(api('/auth/forgot-password'), () =>
        HttpResponse.json({
          message:
            'Si un compte correspond à cette adresse, un lien de réinitialisation vient de lui être envoyé.',
        }),
      ),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/mot-de-passe-oublie')

    await utilisateur.type(await screen.findByLabelText('Adresse e-mail'), 'qui@exemple.com')
    await utilisateur.click(screen.getByRole('button', { name: 'Envoyer le lien' }))

    expect(await screen.findByText(/si un compte correspond à cette adresse/i)).toBeInTheDocument()
  })
})
