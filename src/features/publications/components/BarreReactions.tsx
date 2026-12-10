import { clsx } from 'clsx'
import { useState } from 'react'
import type { Reactions } from '@/types/api'
import type { Espace } from '../api'
import { useReagir } from '../api'
import { REACTIONS } from '../libelles'

/**
 * Les quatre réactions, avec leur nombre. Choisir la sienne la remplace ;
 * la choisir de nouveau la retire. Lecture seule si l'on ne peut pas interagir.
 */
export function BarreReactions({
  espace,
  cible,
  id,
  reactions,
  actif,
  compacte = false,
}: {
  espace: Espace
  cible: 'posts' | 'comments'
  id: string
  reactions: Reactions
  actif: boolean
  compacte?: boolean
}) {
  const reagir = useReagir(espace, cible, id)
  // Compteurs renvoyés par le serveur après une réaction, sans recharger le fil.
  const [aJour, setAJour] = useState<Reactions | null>(null)
  const etat = aJour ?? reactions

  return (
    <fieldset
      className={clsx(
        'flex min-w-0 flex-wrap items-center',
        compacte ? 'gap-1' : 'gap-x-3.5 sm:gap-x-5',
      )}
    >
      <legend className="sr-only">Réactions</legend>
      {REACTIONS.map(({ type, libelle, icone: Icone }) => {
        const nombre = etat.par_type[type] ?? 0
        const mienne = etat.mienne === type
        if (!actif && nombre === 0) return null

        return (
          <button
            key={type}
            type="button"
            disabled={!actif || reagir.isPending}
            aria-pressed={mienne}
            onClick={() =>
              reagir.mutate(mienne ? null : type, { onSuccess: (nouveau) => setAJour(nouveau) })
            }
            title={libelle}
            className={clsx(
              'inline-flex items-center gap-1.5 transition-colors disabled:cursor-default',
              compacte
                ? 'min-h-8 rounded-full border px-2.5 text-[13px]'
                : 'min-h-11 text-[14px] font-medium',
              compacte &&
                (mienne
                  ? 'border-accent bg-accent/10'
                  : 'border-ligne enabled:hover:border-ligne-forte'),
              mienne ? 'text-accent' : 'text-encre-douce enabled:hover:text-encre',
            )}
          >
            <Icone aria-hidden="true" className="size-4" strokeWidth={1.8} />
            <span className={clsx(compacte && nombre === 0 && 'sr-only')}>{libelle}</span>
            {nombre > 0 && (
              <span className="tabular-nums">
                {!compacte && <span aria-hidden="true">· </span>}
                {nombre}
              </span>
            )}
          </button>
        )
      })}
      {reagir.isError && (
        <span role="alert" className="text-[13px] text-danger">
          {reagir.error.message}
        </span>
      )}
    </fieldset>
  )
}
