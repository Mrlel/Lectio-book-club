import { dureeLisible } from '@/lib/format'
import type { Objectif, PeriodeObjectif, TypeObjectif } from '@/types/api'

export const TYPES_OBJECTIF: Record<
  TypeObjectif,
  { libelle: string; unite: (nombre: number) => string }
> = {
  livres: { libelle: 'Livres terminés', unite: (n) => (n > 1 ? 'livres' : 'livre') },
  pages: { libelle: 'Pages lues', unite: (n) => (n > 1 ? 'pages' : 'page') },
  minutes: { libelle: 'Temps de lecture', unite: (n) => (n > 1 ? 'minutes' : 'minute') },
  mots: { libelle: 'Nouveaux mots', unite: (n) => (n > 1 ? 'nouveaux mots' : 'nouveau mot') },
  seances: { libelle: 'Séances de lecture', unite: (n) => (n > 1 ? 'séances' : 'séance') },
}

export const PERIODES_OBJECTIF: Record<
  PeriodeObjectif,
  { libelle: string; par: string; courante: string }
> = {
  jour: { libelle: 'Jour', par: 'par jour', courante: 'aujourd’hui' },
  semaine: { libelle: 'Semaine', par: 'par semaine', courante: 'cette semaine' },
  mois: { libelle: 'Mois', par: 'par mois', courante: 'ce mois-ci' },
  annee: { libelle: 'Année', par: 'par an', courante: 'cette année' },
}

/** Objectifs proposés à qui n'en a pas encore (cahier des charges). */
export const SUGGESTIONS: { type: TypeObjectif; periode: PeriodeObjectif; valeur_cible: number }[] =
  [
    { type: 'livres', periode: 'mois', valeur_cible: 2 },
    { type: 'pages', periode: 'semaine', valeur_cible: 150 },
    { type: 'minutes', periode: 'jour', valeur_cible: 20 },
    { type: 'mots', periode: 'semaine', valeur_cible: 10 },
    { type: 'seances', periode: 'semaine', valeur_cible: 4 },
  ]

/** « 45 min », « 1 h 05 » pour le temps ; le nombre seul sinon. */
export function valeurLisible(type: TypeObjectif, valeur: number): string {
  return type === 'minutes' ? dureeLisible(valeur) : valeur.toLocaleString('fr-FR')
}

/** « 20 minutes par jour », « 2 livres par mois ». */
export function phraseObjectif(objectif: Pick<Objectif, 'type' | 'periode' | 'valeur_cible'>) {
  const { valeur_cible: cible, type, periode } = objectif
  const quantite =
    type === 'minutes' && cible >= 60
      ? dureeLisible(cible)
      : `${cible.toLocaleString('fr-FR')} ${TYPES_OBJECTIF[type].unite(cible)}`

  return `${quantite} ${PERIODES_OBJECTIF[periode].par}`
}

const formatJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const formatJourCourt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const formatMois = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })

/** Date AAAA-MM-JJ lue dans le fuseau local, sans décalage. */
export function dateLocale(ymd: string): Date {
  const [annee = 0, mois = 1, jour = 1] = ymd.split('-').map(Number)

  return new Date(annee, mois - 1, jour)
}

/** « 9 décembre », « semaine du 7 au 13 déc. », « décembre 2026 », « 2026 ». */
export function libellePeriode(periode: PeriodeObjectif, debut: string, fin: string): string {
  const depart = dateLocale(debut)
  switch (periode) {
    case 'jour':
      return formatJour.format(depart)
    case 'semaine':
      return `semaine du ${formatJourCourt.format(depart)} au ${formatJourCourt.format(dateLocale(fin))}`
    case 'mois':
      return formatMois.format(depart)
    case 'annee':
      return String(depart.getFullYear())
  }
}
