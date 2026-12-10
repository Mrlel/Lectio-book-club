import { CircleCheck, CirclePause, Clock3, TrendingUp } from 'lucide-react'
import { dateLongue, pluriel } from '@/lib/format'
import type { Objectif } from '@/types/api'
import { valeurLisible } from '../libelles'

/**
 * Où en est l'objectif, en clair : atteint, dans les temps, en retard, en pause.
 * Toujours une icône et un texte (jamais la couleur seule).
 */
export function EtatObjectif({ objectif }: { objectif: Objectif }) {
  const courante = objectif.courante
  const ligne = 'flex items-center gap-1.5 text-[14px]'

  if (!objectif.actif) {
    return (
      <p className={`${ligne} text-encre-douce`}>
        <CirclePause aria-hidden="true" className="size-4" /> En pause
      </p>
    )
  }
  if (!courante) return null

  if (courante.atteint) {
    return (
      <p className={`${ligne} font-semibold text-accent`}>
        <CircleCheck aria-hidden="true" className="size-4" />
        Objectif atteint{courante.atteint_le && ` le ${dateLongue(courante.atteint_le)}`}
      </p>
    )
  }
  if (objectif.termine) {
    return (
      <p className={`${ligne} text-encre-douce`}>
        <Clock3 aria-hidden="true" className="size-4" /> Terminé sans être atteint
      </p>
    )
  }

  const reste = valeurLisible(objectif.type, courante.reste)
  const delai =
    courante.jours_restants === 0
      ? 'aujourd’hui'
      : `${pluriel(courante.jours_restants, 'jour')} ${courante.jours_restants > 1 ? 'restants' : 'restant'}`

  return (
    <p className={`${ligne} text-encre-douce`}>
      {courante.valeur >= courante.attendu ? (
        <>
          <TrendingUp aria-hidden="true" className="size-4 text-encre" />
          <span>
            <span className="font-semibold text-encre">Dans les temps</span> · encore {reste},{' '}
            {delai}
          </span>
        </>
      ) : (
        <>
          <Clock3 aria-hidden="true" className="size-4 text-encre" />
          <span>
            <span className="font-semibold text-encre">À rattraper</span> · encore {reste}, {delai}
          </span>
        </>
      )}
    </p>
  )
}
