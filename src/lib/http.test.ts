import { http as mswHttp, HttpResponse } from 'msw'
import { serveurTest } from '@/test/serveur'
import { ErreurApi, http } from './http'

// En test (jsdom), les URL relatives sont résolues sur http://localhost:3000.
const api = (chemin: string) => `http://localhost:3000/api/v1${chemin}`

async function capturerErreur(promesse: Promise<unknown>): Promise<ErreurApi> {
  try {
    await promesse
  } catch (erreur) {
    if (erreur instanceof ErreurApi) return erreur
    throw erreur
  }
  throw new Error('La requête aurait dû échouer.')
}

describe('Client HTTP', () => {
  it('normalise une erreur de validation avec ses messages par champ', async () => {
    serveurTest.use(
      mswHttp.post(api('/livres'), () =>
        HttpResponse.json(
          {
            message: 'Le titre est obligatoire.',
            errors: { titre: ['Le titre est obligatoire.'] },
          },
          { status: 422 },
        ),
      ),
    )

    const erreur = await capturerErreur(http.post('/livres', {}))

    expect(erreur.estValidation).toBe(true)
    expect(erreur.message).toBe('Le titre est obligatoire.')
    expect(erreur.erreurs.titre).toEqual(['Le titre est obligatoire.'])
  })

  it("signale une absence d'authentification", async () => {
    serveurTest.use(
      mswHttp.get(api('/auth/user'), () =>
        HttpResponse.json({ message: 'Authentification requise.' }, { status: 401 }),
      ),
    )

    const erreur = await capturerErreur(http.get('/auth/user'))

    expect(erreur.estNonAuthentifie).toBe(true)
  })

  it("n'expose jamais le détail d'une erreur serveur", async () => {
    serveurTest.use(
      mswHttp.get(api('/statistiques'), () =>
        HttpResponse.json({ message: 'SQLSTATE[42S02]: table inconnue' }, { status: 500 }),
      ),
    )

    const erreur = await capturerErreur(http.get('/statistiques'))

    expect(erreur.statut).toBe(500)
    expect(erreur.message).not.toContain('SQLSTATE')
  })

  it('signale une erreur réseau de façon lisible', async () => {
    serveurTest.use(mswHttp.get(api('/hors-ligne'), () => HttpResponse.error()))

    const erreur = await capturerErreur(http.get('/hors-ligne'))

    expect(erreur.statut).toBe(0)
    expect(erreur.message).toMatch(/impossible de joindre le serveur/i)
  })
})
