import { clsx } from 'clsx'
import { Star } from 'lucide-react'
import { useId } from 'react'

/**
 * Appréciation de 1 à 5 étoiles : affichage seul, ou choix (boutons radio
 * accessibles au clavier) quand `onChange` est fourni.
 */
export function Etoiles({
  valeur,
  onChange,
  className,
}: {
  valeur: number
  onChange?: (valeur: number) => void
  className?: string
}) {
  const nom = useId()

  if (!onChange) {
    return (
      <p className={clsx('flex gap-0.5 text-accent', className)}>
        <span className="sr-only">{valeur} sur 5</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            aria-hidden="true"
            className="size-4"
            fill={n <= valeur ? 'currentColor' : 'none'}
            strokeWidth={1.6}
          />
        ))}
      </p>
    )
  }

  return (
    <fieldset className={clsx('flex flex-col gap-1.5', className)}>
      <legend className="mb-1.5 font-semibold">Votre note</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer text-accent">
            <input
              type="radio"
              name={nom}
              value={n}
              checked={valeur === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <span className="sr-only">{n} sur 5</span>
            <Star
              aria-hidden="true"
              className="size-8 rounded-xs peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
              fill={n <= valeur ? 'currentColor' : 'none'}
              strokeWidth={1.4}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
