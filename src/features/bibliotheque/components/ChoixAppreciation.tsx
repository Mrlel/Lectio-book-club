import { clsx } from 'clsx'
import { Star } from 'lucide-react'
import type { UseFormRegisterReturn } from 'react-hook-form'

/** Appréciation de 1 à 5 étoiles (boutons radio), ou aucune. */
export function ChoixAppreciation({
  enregistrement,
  valeur,
}: {
  enregistrement: UseFormRegisterReturn
  valeur: string
}) {
  const note = Number(valeur) || 0

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">
        Appréciation <span className="font-normal text-encre-douce">(facultatif)</span>
      </legend>
      <div className="flex flex-wrap items-center gap-1">
        {[1, 2, 3, 4, 5].map((etoiles) => (
          <label
            key={etoiles}
            className="flex size-11 cursor-pointer items-center justify-center rounded-xs text-accent hover:bg-fond-doux has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              value={etoiles.toString()}
              className="sr-only"
              {...enregistrement}
            />
            <Star
              aria-hidden="true"
              className={clsx('size-6', etoiles <= note && 'fill-current')}
              strokeWidth={1.6}
            />
            <span className="sr-only">{etoiles === 1 ? '1 étoile' : `${etoiles} étoiles`}</span>
          </label>
        ))}
        <label className="ml-1 flex min-h-11 cursor-pointer items-center rounded-xs px-3 text-sm text-encre-douce hover:bg-fond-doux has-checked:text-encre has-focus-visible:outline-2 has-focus-visible:outline-accent">
          <input type="radio" value="" className="sr-only" {...enregistrement} />
          Aucune
        </label>
      </div>
    </fieldset>
  )
}
