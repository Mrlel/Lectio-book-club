/** Utilitaires d'affichage (dates, nombres, initiales), en français. */

const formatDateLongue = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const formatJour = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const formatJourComplet = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const formatRelatif = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' })

export function dateLongue(iso: string | null | undefined): string {
  return iso ? formatDateLongue.format(new Date(iso)) : ''
}

/** Date du jour (ou d'une date donnée) au format AAAA-MM-JJ, dans le fuseau local. */
export function dateIso(date: Date = new Date()): string {
  const mois = String(date.getMonth() + 1).padStart(2, '0')
  const jour = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${mois}-${jour}`
}

/** « mardi 8 décembre 2026 » à partir de AAAA-MM-JJ, sans décalage de fuseau. */
export function jourCalendaire(ymd: string): string {
  const [annee = 0, mois = 1, jour = 1] = ymd.split('-').map(Number)

  return formatJourComplet.format(new Date(annee, mois - 1, jour))
}

/** « 45 min », « 1 h 05 », « 2 h » */
export function dureeLisible(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const heures = Math.floor(minutes / 60)
  const reste = minutes % 60

  return reste ? `${heures} h ${String(reste).padStart(2, '0')}` : `${heures} h`
}

/** « Mardi 8 décembre » */
export function jourDuMois(date: Date = new Date()): string {
  const texte = formatJour.format(date)

  return texte.charAt(0).toUpperCase() + texte.slice(1)
}

/** « il y a 5 minutes », « hier »… */
export function ilYA(iso: string, maintenant: Date = new Date()): string {
  const secondes = Math.round((new Date(iso).getTime() - maintenant.getTime()) / 1000)
  const unites: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]

  for (const [unite, duree] of unites) {
    if (Math.abs(secondes) >= duree) {
      return formatRelatif.format(Math.round(secondes / duree), unite)
    }
  }

  return 'à l’instant'
}

/** « Bonjour » le jour, « Bonsoir » à partir de 18 h. */
export function salutation(date: Date = new Date()): string {
  const heure = date.getHours()

  return heure >= 5 && heure < 18 ? 'Bonjour' : 'Bonsoir'
}

export function pluriel(nombre: number, singulier: string, plurielForme = `${singulier}s`): string {
  return `${nombre.toLocaleString('fr-FR')} ${nombre > 1 ? plurielForme : singulier}`
}

export function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean)
  const lettres = mots.length > 1 ? [mots[0], mots[mots.length - 1]] : [mots[0] ?? '?']

  return lettres
    .map((mot) => mot?.charAt(0) ?? '')
    .join('')
    .toUpperCase()
}

export function prenom(nom: string): string {
  return nom.trim().split(/\s+/)[0] ?? nom
}

/** Résumé lisible d'un user-agent : « Firefox sur Windows ». */
export function decrireNavigateur(userAgent: string): string {
  const navigateurs: [RegExp, string][] = [
    [/Edg\//, 'Edge'],
    [/OPR\/|Opera/, 'Opera'],
    [/Firefox\//, 'Firefox'],
    [/Chrome\//, 'Chrome'],
    [/Safari\//, 'Safari'],
  ]
  const systemes: [RegExp, string][] = [
    [/Android/, 'Android'],
    [/iPhone|iPad|iOS/, 'iOS'],
    [/Windows/, 'Windows'],
    [/Mac OS X|Macintosh/, 'macOS'],
    [/Linux/, 'Linux'],
  ]
  const navigateur = navigateurs.find(([motif]) => motif.test(userAgent))?.[1]
  const systeme = systemes.find(([motif]) => motif.test(userAgent))?.[1]

  if (navigateur && systeme) return `${navigateur} sur ${systeme}`

  return navigateur ?? systeme ?? 'Appareil inconnu'
}
