import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export type TonBadge = 'accent' | 'plein' | 'vide' | 'surligne' | 'neutre'

/** Pastille de couleur devant l'étiquette (maquette : état de lecture, rôle…). */
const MARQUES: Record<TonBadge, string> = {
  accent: 'border-accent bg-accent',
  plein: 'border-encre bg-encre',
  vide: 'border-encre bg-fond',
  surligne: 'border-encre bg-surligneur',
  neutre: 'border-encre-douce bg-fond',
}

/** Étiquette en capitales, précédée d'une petite pastille ronde qui en porte le ton. */
export function Badge({
  ton = 'neutre',
  children,
  className,
}: {
  ton?: TonBadge
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-2 etiquette whitespace-nowrap text-encre',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={clsx('size-2.25 shrink-0 rounded-full border', MARQUES[ton])}
      />
      {children}
    </span>
  )
}
