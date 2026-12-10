import type { TypeNote, VisibiliteNote } from '@/types/api'

export const TYPES_NOTE: { code: TypeNote; libelle: string; aide: string }[] = [
  { code: 'reflexion', libelle: 'Réflexion', aide: 'Ce que le passage éveille en vous.' },
  { code: 'idee_principale', libelle: 'Idée principale', aide: 'La thèse ou le fil du chapitre.' },
  {
    code: 'passage_important',
    libelle: 'Passage important',
    aide: 'Un passage résumé ou paraphrasé.',
  },
  {
    code: 'question',
    libelle: 'Question',
    aide: 'Une question soulevée par l’auteur ou par vous.',
  },
  { code: 'critique', libelle: 'Critique', aide: 'Votre jugement sur le livre.' },
]

export const libelleType = (code: TypeNote) =>
  TYPES_NOTE.find((type) => type.code === code)?.libelle ?? code

export const VISIBILITES: { code: VisibiliteNote; libelle: string; aide: string }[] = [
  { code: 'privee', libelle: 'Privée', aide: 'Vous seul.' },
  { code: 'communaute', libelle: 'Un cercle', aide: 'Les membres d’une communauté.' },
  { code: 'publique', libelle: 'Publique', aide: 'Tout lecteur connecté à Lectorum.' },
]

/** « Privée », « Club d’Abidjan », « Publique ». */
export function libellePortee(contenu: {
  visibilite: VisibiliteNote
  communaute: { nom: string } | null
}): string {
  if (contenu.visibilite === 'communaute') return contenu.communaute?.nom ?? 'Communauté'

  return contenu.visibilite === 'publique' ? 'Publique' : 'Privée'
}

export const LONGUEUR_CITATION = 600
