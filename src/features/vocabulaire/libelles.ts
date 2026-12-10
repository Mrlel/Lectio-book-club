import type { TonBadge } from '@/components/ui/Badge'
import type { NatureGrammaticale, StatutMot, TypeExercice } from '@/types/api'
import type { ModeRevision } from './api'

export const NATURES: { code: NatureGrammaticale; libelle: string; abrege: string }[] = [
  { code: 'nom', libelle: 'Nom', abrege: 'n.' },
  { code: 'verbe', libelle: 'Verbe', abrege: 'v.' },
  { code: 'adjectif', libelle: 'Adjectif', abrege: 'adj.' },
  { code: 'adverbe', libelle: 'Adverbe', abrege: 'adv.' },
  { code: 'locution', libelle: 'Locution', abrege: 'loc.' },
  { code: 'pronom', libelle: 'Pronom', abrege: 'pron.' },
  { code: 'preposition', libelle: 'Préposition', abrege: 'prép.' },
  { code: 'conjonction', libelle: 'Conjonction', abrege: 'conj.' },
  { code: 'interjection', libelle: 'Interjection', abrege: 'interj.' },
  { code: 'determinant', libelle: 'Déterminant', abrege: 'dét.' },
  { code: 'autre', libelle: 'Autre', abrege: '' },
]

export const abregeNature = (code: NatureGrammaticale) =>
  NATURES.find((nature) => nature.code === code)?.abrege ?? ''

export const libelleNature = (code: NatureGrammaticale) =>
  NATURES.find((nature) => nature.code === code)?.libelle ?? code

export const STATUTS_MOT: { code: StatutMot; libelle: string; ton: TonBadge }[] = [
  { code: 'nouveau', libelle: 'Nouveau', ton: 'surligne' },
  { code: 'en_apprentissage', libelle: 'En apprentissage', ton: 'accent' },
  { code: 'maitrise', libelle: 'Maîtrisé', ton: 'plein' },
]

export const statutMot = (code: StatutMot) =>
  STATUTS_MOT.find((statut) => statut.code === code) ?? STATUTS_MOT[0]!

export const MODES_REVISION: { code: ModeRevision; libelle: string; aide: string }[] = [
  { code: 'melange', libelle: 'Mélange', aide: 'Un exercice différent à chaque mot.' },
  { code: 'carte_memoire', libelle: 'Cartes', aide: 'Le mot, puis sa définition : soyez honnête.' },
  { code: 'qcm_definition', libelle: 'Définitions', aide: 'Retrouvez la définition parmi quatre.' },
  { code: 'qcm_mot', libelle: 'Mots', aide: 'Retrouvez le mot à partir de sa définition.' },
  { code: 'saisie_mot', libelle: 'Écriture', aide: 'Écrivez le mot qui correspond.' },
]

export const LIBELLES_EXERCICE: Record<TypeExercice, string> = {
  carte_memoire: 'Carte mémoire',
  qcm_definition: 'Choisir la définition',
  qcm_mot: 'Choisir le mot',
  saisie_mot: 'Écrire le mot',
  phrase_a_completer: 'Phrase à compléter',
}

/** Découpe une liste saisie (« tenace, obstiné ») en termes. */
export function versListe(saisie: string): string[] {
  return saisie
    .split(/[,;]/)
    .map((terme) => terme.trim())
    .filter(Boolean)
}
