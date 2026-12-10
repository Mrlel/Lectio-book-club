import type { TonBadge } from '@/components/ui/Badge'
import type { FormatLivre, RoleAuteur, StatutLecture, TriBibliotheque } from '@/types/api'

export const STATUTS: { code: StatutLecture; libelle: string; pluriel: string }[] = [
  { code: 'a_lire', libelle: 'À lire', pluriel: 'À lire' },
  { code: 'en_cours', libelle: 'En cours', pluriel: 'En cours' },
  { code: 'termine', libelle: 'Terminé', pluriel: 'Terminés' },
  { code: 'en_pause', libelle: 'En pause', pluriel: 'En pause' },
  { code: 'abandonne', libelle: 'Abandonné', pluriel: 'Abandonnés' },
]

export const libelleStatut = (code: StatutLecture) =>
  STATUTS.find((statut) => statut.code === code)?.libelle ?? code

const TONS_STATUT = {
  en_cours: 'accent',
  termine: 'plein',
  a_lire: 'vide',
  en_pause: 'surligne',
  abandonne: 'neutre',
} as const satisfies Record<StatutLecture, TonBadge>

/** Ton du badge selon l'état de lecture. */
export const tonStatut = (code: StatutLecture) => TONS_STATUT[code]

export const FORMATS: { code: FormatLivre; libelle: string }[] = [
  { code: 'papier', libelle: 'Papier' },
  { code: 'numerique', libelle: 'Numérique' },
  { code: 'audio', libelle: 'Audio' },
]

export const libelleFormat = (code: FormatLivre) =>
  FORMATS.find((format) => format.code === code)?.libelle ?? code

export const ROLES_AUTEUR: { code: RoleAuteur; libelle: string }[] = [
  { code: 'auteur', libelle: 'Auteur' },
  { code: 'traducteur', libelle: 'Traduction' },
  { code: 'illustrateur', libelle: 'Illustrations' },
  { code: 'prefacier', libelle: 'Préface' },
]

export const TRIS: { code: TriBibliotheque; libelle: string }[] = [
  { code: 'ajout', libelle: 'Date d’ajout' },
  { code: 'lecture', libelle: 'Date de lecture' },
  { code: 'titre', libelle: 'Titre' },
]

/** Langues proposées (codes ISO 639-1/639-3 acceptés par l'API). */
export const LANGUES: { code: string; libelle: string }[] = [
  { code: 'fr', libelle: 'Français' },
  { code: 'en', libelle: 'Anglais' },
  { code: 'es', libelle: 'Espagnol' },
  { code: 'pt', libelle: 'Portugais' },
  { code: 'de', libelle: 'Allemand' },
  { code: 'it', libelle: 'Italien' },
  { code: 'ar', libelle: 'Arabe' },
  { code: 'sw', libelle: 'Swahili' },
  { code: 'wo', libelle: 'Wolof' },
  { code: 'bm', libelle: 'Bambara' },
  { code: 'ln', libelle: 'Lingala' },
  { code: 'yo', libelle: 'Yoruba' },
  { code: 'zh', libelle: 'Chinois' },
  { code: 'ja', libelle: 'Japonais' },
  { code: 'ru', libelle: 'Russe' },
  { code: 'la', libelle: 'Latin' },
]

export const libelleLangue = (code: string | null) =>
  code ? (LANGUES.find((langue) => langue.code === code)?.libelle ?? code) : null

/** Auteurs principaux, pour l'affichage compact (« A et B », « A et al. »). */
export function nomsAuteurs(auteurs: { nom_complet: string; role: RoleAuteur }[]): string {
  const principaux = auteurs.filter((auteur) => auteur.role === 'auteur')
  const liste = (principaux.length > 0 ? principaux : auteurs).map((auteur) => auteur.nom_complet)

  if (liste.length <= 2) return liste.join(' et ')

  return `${liste[0]} et al.`
}
