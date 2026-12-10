import { clsx } from 'clsx'

interface ChargementProps {
  taille?: 'petite' | 'normale'
  libelle?: string
  className?: string
}

/** Indicateur de chargement ; le libellé n'est lu que par les lecteurs d'écran. */
export function Chargement({
  taille = 'normale',
  libelle = 'Chargement…',
  className,
}: ChargementProps) {
  return (
    <output className={clsx('inline-flex items-center', className)}>
      <span
        aria-hidden="true"
        className={clsx(
          'animate-spin rounded-full border-2 border-current border-r-transparent',
          taille === 'petite' ? 'size-4' : 'size-6',
        )}
      />
      <span className="sr-only">{libelle}</span>
    </output>
  )
}

/** Chargement d'une page entière ou d'une section. */
export function ChargementBloc({ libelle = 'Chargement…' }: { libelle?: string }) {
  return (
    <div className="flex min-h-40 items-center justify-center text-accent">
      <Chargement libelle={libelle} />
    </div>
  )
}
