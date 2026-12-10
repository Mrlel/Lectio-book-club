import { clsx } from 'clsx'
import { useState } from 'react'
import type { CSSProperties } from 'react'
import { CouvertureLivre } from '@/components/ui/CouvertureLivre'
import type { LivreCelebre } from '../livresCelebres'

/**
 * Bande de couvertures qui défile sans fin (la liste est doublée pour boucler
 * sans saut). Elle s'arrête au survol ou au focus, et ne bouge pas si
 * l'utilisateur limite les animations : elle se fait alors défiler au doigt.
 */
export function BandeLivres({
  livres,
  largeur,
  duree,
  inverse = false,
}: {
  livres: LivreCelebre[]
  /** Largeur d'une couverture, en pixels. */
  largeur: number
  /** Durée d'un tour complet, en secondes. */
  duree: number
  inverse?: boolean
}) {
  return (
    <div className="bande-defilante">
      <ul
        className="defilement flex w-max gap-5 px-2.5 sm:gap-7 sm:px-3.5"
        data-sens={inverse ? 'inverse' : undefined}
        style={{ '--duree': `${duree}s` } as CSSProperties}
      >
        {[...livres, ...livres].map((livre, index) => (
          <li
            key={`${livre.titre}-${index}`}
            // Seconde copie : purement visuelle, ignorée des lecteurs d'écran.
            aria-hidden={index >= livres.length || undefined}
          >
            <CouvertureCelebre livre={livre} largeur={largeur} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function CouvertureCelebre({ livre, largeur }: { livre: LivreCelebre; largeur: number }) {
  // Image absente (pas encore déposée) : couverture typographique à la place.
  const [sansImage, setSansImage] = useState(false)
  const classe =
    'block shadow-[0_2px_4px_rgb(15_15_16/0.10),0_18px_30px_-16px_rgb(15_15_16/0.45)] transition-transform duration-300 ease-out hover:-translate-y-1.5'

  if (sansImage) {
    return (
      <div className={classe}>
        <CouvertureLivre
          titre={livre.titre}
          auteur={livre.auteur}
          fond={livre.fond}
          encre={livre.encre}
          largeur={largeur}
        />
      </div>
    )
  }

  return (
    <img
      src={livre.image}
      alt={`${livre.titre}, ${livre.auteur}`}
      width={largeur}
      height={Math.round(largeur * 1.5)}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setSansImage(true)}
      className={clsx(classe, 'aspect-[2/3] rounded-[3px] bg-fond-doux object-cover')}
      style={{ width: largeur }}
    />
  )
}
