/** Clé de session : code d'un lien d'invitation ouvert avant la connexion. */
export const CLE_INVITATION = 'lectio.invitation'

/** « k7qm 2xrd-h9wb » → « K7QM-2XRD-H9WB » (12 caractères au plus). */
export function formaterCode(saisie: string): string {
  const brut = saisie
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12)

  return brut.match(/.{1,4}/g)?.join('-') ?? ''
}

export const codeComplet = (code: string) => code.replace(/-/g, '').length === 12
