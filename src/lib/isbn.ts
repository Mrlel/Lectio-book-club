/**
 * Contrôle d'un ISBN-10 ou ISBN-13 (clé de contrôle comprise), comme l'API.
 * Tirets et espaces acceptés.
 */
export function nettoyerIsbn(saisie: string): string {
  return saisie.replace(/[\s\-‐‑–]/g, '').toUpperCase()
}

export function isbnValide(saisie: string): boolean {
  const isbn = nettoyerIsbn(saisie)

  if (/^\d{9}[\dX]$/.test(isbn)) {
    const somme = [...isbn].reduce(
      (total, caractere, i) => total + (caractere === 'X' ? 10 : Number(caractere)) * (10 - i),
      0,
    )
    return somme % 11 === 0
  }

  if (/^97[89]\d{10}$/.test(isbn)) {
    const somme = [...isbn.slice(0, 12)].reduce(
      (total, chiffre, i) => total + Number(chiffre) * (i % 2 === 0 ? 1 : 3),
      0,
    )
    return (10 - (somme % 10)) % 10 === Number(isbn[12])
  }

  return false
}

/** Une saisie de recherche ressemble-t-elle à un ISBN ? */
export function ressembleAUnIsbn(saisie: string): boolean {
  return /^[\d\s-]{9,17}[\dXx]?$/.test(saisie.trim()) && isbnValide(saisie)
}
