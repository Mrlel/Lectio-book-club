import { Heart, Lightbulb, PartyPopper, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { MotifSignalement, TypePublication, TypeReaction } from '@/types/api'

export const TYPES_PUBLICATION: { type: TypePublication; libelle: string; aide: string }[] = [
  { type: 'discussion', libelle: 'Discussion', aide: 'Une question, un sujet à débattre.' },
  { type: 'avis', libelle: 'Avis', aide: 'Votre avis sur un livre, avec une note.' },
  { type: 'progression', libelle: 'Progression', aide: 'Où vous en êtes dans votre lecture.' },
  { type: 'recommandation', libelle: 'Recommandation', aide: 'Un livre à conseiller.' },
  { type: 'decouverte', libelle: 'Découverte', aide: 'Une trouvaille littéraire à partager.' },
  { type: 'note', libelle: 'Note', aide: 'L’une de vos notes de lecture partagées.' },
  { type: 'citation', libelle: 'Citation', aide: 'Un passage que vous avez relevé.' },
]

export function libelleType(type: TypePublication): string {
  return TYPES_PUBLICATION.find((t) => t.type === type)?.libelle ?? type
}

/** Types rattachés à un livre de la bibliothèque (obligatoire, ou facultatif). */
export const LIVRE_OBLIGATOIRE: TypePublication[] = ['progression', 'avis', 'recommandation']
export const LIVRE_POSSIBLE: TypePublication[] = [...LIVRE_OBLIGATOIRE, 'decouverte', 'discussion']

export const REACTIONS: { type: TypeReaction; libelle: string; icone: LucideIcon }[] = [
  { type: 'jaime', libelle: 'J’aime', icone: Heart },
  { type: 'inspirant', libelle: 'Inspirant', icone: Sparkles },
  { type: 'utile', libelle: 'Utile', icone: Lightbulb },
  { type: 'bravo', libelle: 'Bravo', icone: PartyPopper },
]

export const MOTIFS_SIGNALEMENT: { motif: MotifSignalement; libelle: string }[] = [
  { motif: 'spam', libelle: 'Spam ou publicité' },
  { motif: 'harcelement', libelle: 'Harcèlement ou propos haineux' },
  { motif: 'inapproprie', libelle: 'Contenu inapproprié' },
  { motif: 'droits_auteur', libelle: 'Atteinte aux droits d’auteur' },
  { motif: 'autre', libelle: 'Autre raison' },
]
