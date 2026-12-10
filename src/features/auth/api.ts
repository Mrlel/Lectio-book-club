import { ErreurApi, http, initialiserCsrf } from '@/lib/http'
import type { Enveloppe, Utilisateur } from '@/types/api'

/** Utilisateur connecté, ou null si aucune session valide. */
export async function recupererUtilisateur(): Promise<Utilisateur | null> {
  try {
    const { data } = await http.get<Enveloppe<Utilisateur>>('/auth/user')

    return data.data
  } catch (erreur) {
    if (erreur instanceof ErreurApi && erreur.sessionPerdue) {
      return null
    }
    throw erreur
  }
}

export interface DonneesConnexion {
  email: string
  password: string
  remember: boolean
}

/**
 * Session déjà ouverte (autre onglet, double envoi) : le serveur répond
 * « deja_connecte ». C'est un succès pour l'interface, qui recharge alors la
 * session et mène au tableau de bord.
 */
async function sansErreurSiDejaConnecte(requete: Promise<unknown>): Promise<void> {
  try {
    await requete
  } catch (erreur) {
    if (!(erreur instanceof ErreurApi && erreur.code === 'deja_connecte')) throw erreur
  }
}

export async function seConnecter(donnees: DonneesConnexion): Promise<void> {
  await initialiserCsrf()
  await sansErreurSiDejaConnecte(http.post('/auth/login', donnees))
}

export interface DonneesInscription {
  name: string
  pseudo: string
  email: string
  password: string
  password_confirmation: string
}

export async function sInscrire(donnees: DonneesInscription): Promise<void> {
  await initialiserCsrf()
  await sansErreurSiDejaConnecte(http.post('/auth/register', donnees))
}

export async function seDeconnecter(): Promise<void> {
  await http.post('/auth/logout')
}

export async function demanderReinitialisation(email: string): Promise<string> {
  await initialiserCsrf()
  const { data } = await http.post<{ message: string }>('/auth/forgot-password', { email })

  return data.message
}

export interface DonneesReinitialisation {
  token: string
  email: string
  password: string
  password_confirmation: string
}

export async function reinitialiserMotDePasse(donnees: DonneesReinitialisation): Promise<void> {
  await initialiserCsrf()
  await http.post('/auth/reset-password', donnees)
}

export async function renvoyerVerification(): Promise<void> {
  await http.post('/auth/email/verification-notification')
}

export interface ParametresVerification {
  id: string
  hash: string
  expires: string
  signature: string
}

/** Valide le lien signé reçu par e-mail (appel JSON à l'URL signée de l'API). */
export async function verifierEmail({
  id,
  hash,
  expires,
  signature,
}: ParametresVerification): Promise<true> {
  const requete = new URLSearchParams({ expires, signature })
  await http.get(
    `/auth/email/verify/${encodeURIComponent(id)}/${encodeURIComponent(hash)}?${requete.toString()}`,
  )

  return true
}
