import { clsx } from 'clsx'

interface CouvertureLivreProps {
  titre: string
  auteur: string
  /** Couleurs de fond et de texte de la couverture. */
  fond: string
  encre: string
  largeur: number
  className?: string
}

/**
 * Couverture typographique (sans image) : un livre est reconnaissable même
 * sans visuel d'éditeur. Décorative lorsqu'elle accompagne un titre écrit.
 */
export function CouvertureLivre({
  titre,
  auteur,
  fond,
  encre,
  largeur,
  className,
}: CouvertureLivreProps) {
  const echelle = largeur / 150

  return (
    <div
      aria-hidden="true"
      className={clsx(
        'flex aspect-[2/3] flex-none flex-col justify-between overflow-hidden rounded-xs',
        className,
      )}
      style={{
        width: largeur,
        background: fond,
        color: encre,
        padding: `${15 * echelle}px ${15 * echelle}px ${15 * echelle}px ${21 * echelle}px`,
      }}
    >
      <div className="titre-display leading-[1.12]" style={{ fontSize: Math.max(8, 20 * echelle) }}>
        {titre}
      </div>
      <div className="tracking-[.04em]" style={{ fontSize: Math.max(8, 14 * echelle) }}>
        {auteur}
      </div>
    </div>
  )
}
