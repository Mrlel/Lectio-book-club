import {
  CircleCheck,
  Heart,
  MessageCircle,
  Reply,
  Target,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { phraseObjectif, valeurLisible } from '@/features/objectifs/libelles'
import { lienPublication } from '@/features/publications/api'
import type { NotificationLectio } from '@/types/api'

export interface DescriptionNotification {
  texte: string
  /** Où mène la notification (null : rien à ouvrir). */
  lien: string | null
  icone: LucideIcon
}

/** « Aya », « Aya et Awa », « Aya, Awa et Yao ». */
export function nomsActeurs(acteurs: string[]): string {
  if (acteurs.length <= 1) return acteurs[0] ?? 'Quelqu’un'
  return `${acteurs.slice(0, -1).join(', ')} et ${acteurs.at(-1)}`
}

const citation = (extrait?: string) => (extrait ? ` « ${extrait} »` : '')

/** Phrase, lien et icône d'une notification, à partir de ses seules données. */
export function decrire(notification: NotificationLectio): DescriptionNotification {
  const { donnees: d } = notification
  const qui = nomsActeurs(d.acteurs)
  const plusieurs = d.nombre > 1
  const communaute = d.communaute?.nom ?? 'la communauté'
  const publication = d.publication_id
    ? lienPublication(d.communaute?.slug ?? null, d.publication_id)
    : null

  switch (notification.type) {
    case 'commentaire':
      return {
        icone: MessageCircle,
        lien: publication,
        texte: plusieurs
          ? `${d.nombre} nouveaux commentaires sur votre publication${citation(d.extrait)}, de ${qui}`
          : `${qui} a commenté votre publication${citation(d.extrait)}`,
      }
    case 'reponse':
      return {
        icone: Reply,
        lien: publication,
        texte: plusieurs
          ? `${d.nombre} réponses à votre commentaire, de ${qui}`
          : `${qui} a répondu à votre commentaire`,
      }
    case 'reaction':
      return {
        icone: Heart,
        lien: publication,
        texte: plusieurs
          ? `${d.nombre} nouvelles réactions à votre publication${citation(d.extrait)}, dont ${qui}`
          : `${qui} a réagi à votre publication${citation(d.extrait)}`,
      }
    case 'invitation':
      return {
        icone: UserPlus,
        lien: null,
        texte: `${qui} vous invite à rejoindre ${communaute}`,
      }
    case 'demande_adhesion':
      return {
        icone: Users,
        lien: d.communaute ? `/communautes/${d.communaute.slug}/demandes` : null,
        texte: plusieurs
          ? `${d.nombre} demandes pour rejoindre ${communaute}, dont ${qui}`
          : `${qui} demande à rejoindre ${communaute}`,
      }
    case 'demande_acceptee':
      return {
        icone: CircleCheck,
        lien: d.communaute ? `/communautes/${d.communaute.slug}` : null,
        texte: `Bienvenue : votre demande pour rejoindre ${communaute} a été acceptée`,
      }
    case 'rappel_objectif': {
      const objectif =
        d.type && d.periode && d.cible !== undefined
          ? phraseObjectif({ type: d.type, periode: d.periode, valeur_cible: d.cible })
          : 'votre objectif'
      const reste = d.type && d.reste !== undefined ? valeurLisible(d.type, d.reste) : null
      return {
        icone: Target,
        lien: d.objectif_id ? `/objectifs/${d.objectif_id}` : '/objectifs',
        texte: reste
          ? `Rappel : encore ${reste} pour tenir « ${objectif} »`
          : `Rappel : pensez à « ${objectif} »`,
      }
    }
  }
}
