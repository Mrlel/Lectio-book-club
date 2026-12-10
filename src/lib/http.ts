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
  /** Code métier facultatif renvoyé par l'API (ex. « email_non_verifie »). */
  readonly code: string | null

  constructor(
    message: string,
    statut: number,
    erreurs: Record<string, string[]> = {},
    code: string | null = null,
  ) {
    super(message)
    this.name = 'ErreurApi'
    this.statut = statut
    this.erreurs = erreurs
    this.code = code
  }

  get estValidation(): boolean {
    return this.statut === 422
  }

  get estNonAuthentifie(): boolean {
    return this.statut === 401
  }

  get estIntrouvable(): boolean {
    return this.statut === 404
  }

  get estInterdit(): boolean {
    return this.statut === 403
  }

  /** Session perdue : non authentifié ou compte suspendu entre-temps. */
  get sessionPerdue(): boolean {
    return this.statut === 401 || this.code === 'compte_suspendu'
  }
}

interface CorpsErreur {
  message?: string
  errors?: Record<string, string[]>
  code?: string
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
    const message =
      status >= 500
        ? MESSAGE_INATTENDU
        : status === 413
          ? // Peut venir du serveur web (page HTML) : message toujours en français.
            'Le fichier envoyé dépasse la taille acceptée par le serveur.'
          : (data?.message ?? MESSAGE_INATTENDU)

    return new ErreurApi(message, status, data?.errors ?? {}, data?.code ?? null)
  }

  return new ErreurApi(MESSAGE_INATTENDU, 0)
}

http.interceptors.response.use(
  (reponse) => reponse,
  (erreur: unknown) => Promise.reject(normaliserErreur(erreur)),
)
