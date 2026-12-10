import { clsx } from 'clsx'
import { CouvertureLivre } from '@/components/ui/CouvertureLivre'
import type { Livre } from '@/types/api'
import { nomsAuteurs } from '../libelles'

/** Couleurs des couvertures typographiques (reprises de la maquette). */
const PALETTE: [fond: string, encre: string][] = [
  ['#7E3B28', '#F6E7D3'],
  ['#2C4A3B', '#EFE6CF'],
  ['#C08A2E', '#231A0C'],
  ['#27405C', '#EEF0EA'],
  ['#D9CDB4', '#2B2418'],
  ['#4F5D4A', '#F3EEDF'],
  ['#1E2420', '#E9C9A8'],
  ['#8A5A44', '#FBF1E2'],
]

/** Couleur stable pour un livre donné : même livre, même couverture. */
function couleurs(cle: string): [string, string] {
  let empreinte = 0
  for (const caractere of cle) empreinte = (empreinte * 31 + caractere.charCodeAt(0)) >>> 0

  return PALETTE[empreinte % PALETTE.length] ?? PALETTE[0]!
}

interface CouvertureProps {
  livre: Pick<Livre, 'id' | 'titre'> & {
    couverture_url?: string | null
    /** Contributeurs du catalogue, ou noms déjà mis en forme (notes, citations). */
    auteurs?: Livre['auteurs'] | string[]
  }
  largeur: number
  className?: string
}

/** En dessous de cette largeur, la couverture typographique devient une vignette à initiale. */
const LARGEUR_VIGNETTE = 64

function auteur(auteurs: CouvertureProps['livre']['auteurs']): string {
  if (!auteurs || auteurs.length === 0) return ''

  return typeof auteurs[0] === 'string'
    ? (auteurs as string[]).join(', ')
    : nomsAuteurs(auteurs as Livre['auteurs'])
}

/**
 * Couverture d'un livre : l'image téléversée si elle existe, sinon une
 * couverture typographique. Décorative : le titre est toujours écrit à côté.
 */
export function Couverture({ livre, largeur, className }: CouvertureProps) {
  if (livre.couverture_url) {
    return (
      <img
        src={livre.couverture_url}
        alt=""
        width={largeur}
        height={Math.round(largeur * 1.5)}
        loading="lazy"
        className={clsx('aspect-[2/3] flex-none rounded-xs bg-piste object-cover', className)}
        style={{ width: largeur }}
      />
    )
  }

  const [fond, encre] = couleurs(livre.id)

  if (largeur < LARGEUR_VIGNETTE) {
    // <span> : la vignette se glisse aussi dans une ligne de texte (<p>, <figcaption>).
    return (
      <span
        aria-hidden="true"
        className={clsx(
          'inline-flex aspect-[2/3] flex-none items-center justify-center rounded-xs titre-display',
          className,
        )}
        style={{ width: largeur, background: fond, color: encre, fontSize: largeur * 0.5 }}
      >
        {livre.titre.trim().charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <CouvertureLivre
      titre={livre.titre}
      auteur={auteur(livre.auteurs)}
      fond={fond}
      encre={encre}
      largeur={largeur}
      className={className}
    />
  )
}
