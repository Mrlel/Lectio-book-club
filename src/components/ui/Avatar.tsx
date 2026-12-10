import { clsx } from 'clsx'
import { useState } from 'react'
import { initiales } from '@/lib/format'

interface AvatarProps {
  nom: string
  /** Photo de profil ; à défaut, les initiales. */
  photo?: string | null
  /** Rond : une personne ; carré : une communauté. */
  forme?: 'rond' | 'carre'
  /** Conservé pour compatibilité : les pastilles sont désormais toutes noires. */
  graine?: string
  taille?: 'mini' | 'petite' | 'normale' | 'grande' | 'moyenne' | 'tres-grande' | 'en-tete'
  className?: string
}

const TAILLES = {
  mini: 'size-6 text-[9px]',
  petite: 'size-8.5 text-[11px]',
  normale: 'size-9.5 text-xs',
  grande: 'size-11 text-sm',
  moyenne: 'size-14 text-base',
  'tres-grande': 'size-24 text-2xl',
  'en-tete': 'size-20 text-2xl sm:size-28 sm:text-3xl',
}

/**
 * Photo carrée, ou carré noir aux initiales. Décoratif : le nom est toujours
 * écrit à côté.
 */
export function Avatar({ nom, photo, forme = 'rond', taille = 'normale', className }: AvatarProps) {
  const arrondi = forme === 'rond' ? 'rounded-full' : 'rounded-controle'
  // Image introuvable (retirée entre-temps) : retour aux initiales.
  const [enEchec, setEnEchec] = useState<string | null>(null)

  if (photo && enEchec !== photo) {
    return (
      <img
        src={photo}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        onError={() => setEnEchec(photo)}
        className={clsx('shrink-0 bg-fond-doux object-cover', arrondi, TAILLES[taille], className)}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={clsx(
        'flex shrink-0 items-center justify-center bg-encre font-mono tracking-[0.04em] text-white',
        arrondi,
        TAILLES[taille],
        className,
      )}
    >
      {initiales(nom)}
    </span>
  )
}
