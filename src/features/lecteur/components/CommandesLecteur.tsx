import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'

/** Page précédente / suivante, page courante et saisie directe d'un numéro. */
export function CommandesLecteur({
  page,
  total,
  double,
  onPrecedente,
  onSuivante,
  onAller,
}: {
  page: number
  total: number
  /** Deux pages visibles (la page courante et la suivante). */
  double: boolean
  onPrecedente: () => void
  onSuivante: () => void
  onAller: (page: number) => void
}) {
  const id = useId()
  const [saisie, setSaisie] = useState<string | null>(null)
  const seconde = double && page > 1 && page < total ? page + 1 : null

  const valider = (evenement: FormEvent) => {
    evenement.preventDefault()
    const numero = Number(saisie)
    if (saisie !== null && Number.isInteger(numero) && numero >= 1 && numero <= total)
      onAller(numero)
    setSaisie(null)
  }

  return (
    <nav aria-label="Pages du livre" className="flex items-center justify-center gap-3 sm:gap-5">
      <button
        type="button"
        onClick={onPrecedente}
        disabled={page <= 1}
        aria-label="Page précédente"
        className="flex size-12 items-center justify-center border border-encre text-encre hover:bg-encre hover:text-white disabled:border-ligne disabled:text-ligne disabled:hover:bg-transparent"
      >
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>

      <form onSubmit={valider} className="flex items-center gap-2">
        <label htmlFor={id} className="sr-only">
          Aller à la page
        </label>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={total}
          value={saisie ?? String(page)}
          onFocus={(evenement) => {
            setSaisie(String(page))
            evenement.target.select()
          }}
          onChange={(evenement) => setSaisie(evenement.target.value)}
          onBlur={valider}
          className="champ champ-compact w-20 [appearance:textfield] px-2 text-center font-mono [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="etiquette text-encre-douce" aria-live="polite">
          {seconde ? `– ${seconde} ` : ''}/ {total}
        </span>
      </form>

      <button
        type="button"
        onClick={onSuivante}
        disabled={page >= total || (seconde !== null && seconde >= total)}
        aria-label="Page suivante"
        className="flex size-12 items-center justify-center border border-encre text-encre hover:bg-encre hover:text-white disabled:border-ligne disabled:text-ligne disabled:hover:bg-transparent"
      >
        <ChevronRight aria-hidden="true" className="size-5" />
      </button>
    </nav>
  )
}
