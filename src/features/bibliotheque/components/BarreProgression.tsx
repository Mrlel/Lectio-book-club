import { clsx } from 'clsx'

/** Progression de lecture (0 à 100), annoncée aux lecteurs d'écran. */
export function BarreProgression({
  valeur,
  compacte = false,
  className,
}: {
  valeur: number
  compacte?: boolean
  className?: string
}) {
  return (
    <div className={className}>
      <progress
        max={100}
        value={valeur}
        aria-label="Progression de lecture"
        className="block h-[3px] w-full appearance-none overflow-hidden bg-piste [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-piste [&::-webkit-progress-value]:bg-accent"
      />
      <p className={clsx('etiquette text-encre-douce', compacte ? 'mt-1.5' : 'mt-2')}>
        {valeur} % lu
      </p>
    </div>
  )
}
