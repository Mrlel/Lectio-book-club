import axios, { AxiosError } from 'axios'

/**
 * Client HTTP unique de l'application.
 *
 * Authentification SPA Sanctum : le navigateur envoie le cookie de session
 * (HttpOnly) et Axios recopie le cookie XSRF-TOKEN dans l'en-tête
 * X-XSRF-TOKEN. Aucun jeton ni secret n'est manipulé en JavaScript.
 */
export const http = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

/** Obtient le cookie CSRF ; à appeler avant connexion, inscription, etc. */
export async function initialiserCsrf(): Promise<void> {
  await axios.get('/sanctum/csrf-cookie', { withCredentials: true })
}

/** Erreur d'API normalisée, indépendante d'Axios. */
export class ErreurApi extends Error {
  readonly statut: number
  readonly erreurs: Record<string, string[]>

  constructor(message: string, statut: number, erreurs: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ErreurApi'
    this.statut = statut
    this.erreurs = erreurs
  }

  get estValidation(): boolean {
    return this.statut === 422
  }

  get estNonAuthentifie(): boolean {
    return this.statut === 401
  }
}

interface CorpsErreur {
  message?: string
  errors?: Record<string, string[]>
}

const MESSAGE_RESEAU = 'Impossible de joindre le serveur. Vérifiez votre connexion.'
const MESSAGE_INATTENDU = 'Une erreur inattendue est survenue. Veuillez réessayer.'

/** Convertit n'importe quelle erreur en ErreurApi au message affichable. */
export function normaliserErreur(erreur: unknown): ErreurApi {
  if (erreur instanceof ErreurApi) {
    return erreur
  }

  if (erreur instanceof AxiosError) {
    if (!erreur.response) {
      return new ErreurApi(MESSAGE_RESEAU, 0)
    }

    const { status, data } = erreur.response as { status: number; data?: CorpsErreur }
    const message = status >= 500 ? MESSAGE_INATTENDU : (data?.message ?? MESSAGE_INATTENDU)

    return new ErreurApi(message, status, data?.errors ?? {})
  }

  return new ErreurApi(MESSAGE_INATTENDU, 0)
}

http.interceptors.response.use(
  (reponse) => reponse,
  (erreur: unknown) => Promise.reject(normaliserErreur(erreur)),
)
