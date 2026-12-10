import type { UseInfiniteQueryResult, InfiniteData } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Bouton } from '@/components/ui/Bouton'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import type { Pagination, Seance } from '@/types/api'
import { CarteSeance } from './CarteSeance'

/** Liste paginée de séances (« Afficher les séances précédentes »). */
export function ListeSeances({
  requete,
  contexte,
  modifiable,
  vide,
}: {
  requete: UseInfiniteQueryResult<InfiniteData<Pagination<Seance>>>
  contexte: 'carnet' | 'livre'
  modifiable: boolean
  vide: ReactNode
}) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = requete

  if (isPending) return <SqueletteListe nombre={3} libelle="Chargement des séances…" />
  if (isError)
    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />

  const seances = data.pages.flatMap((page) => page.data)
  if (seances.length === 0) return <>{vide}</>

  return (
    <div className="flex flex-col gap-4">
      <ul className="cascade">
        {seances.map((seance) => (
          <li key={seance.id}>
            <CarteSeance
              seance={seance}
              contexte={contexte}
              modifiable={modifiable && seance.est_auteur}
            />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <Bouton
          variante="secondaire"
          className="self-center"
          enCours={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          Afficher les séances précédentes
        </Bouton>
      )}
    </div>
  )
}
