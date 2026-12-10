import { clsx } from 'clsx'
import { MessagesSquare } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Bouton } from '@/components/ui/Bouton'
import { ListeDeroulante } from '@/components/ui/Champ'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { SqueletteListe } from '@/components/ui/Squelette'
import type { TypePublication } from '@/types/api'
import type { Espace } from '../api'
import { useFil } from '../api'
import { TYPES_PUBLICATION } from '../libelles'
import { CartePublication } from './CartePublication'
import { FormulairePublication } from './FormulairePublication'

/** Fil d'un espace : formulaire de publication, filtre par type, publications. */
export function FilPublications({
  espace,
  peutPublier = true,
  lateral,
}: {
  espace: Espace
  peutPublier?: boolean
  /** Contenu ajouté sous le filtre, dans la colonne de droite. */
  lateral?: ReactNode
}) {
  const [type, setType] = useState<TypePublication | ''>('')
  const fil = useFil(espace, { type })
  const publications = fil.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <div
      className={
        lateral
          ? 'flex flex-wrap items-start gap-14'
          : 'grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_260px]'
      }
    >
      <div className={clsx('flex min-w-0 flex-col gap-8', lateral && 'flex-[2_1_500px]')}>
        {peutPublier && <FormulairePublication espace={espace} />}

        {fil.isPending ? (
          <SqueletteListe avecVignette libelle="Chargement des publications…" />
        ) : fil.isError ? (
          <ErreurChargement message={fil.error.message} onReessayer={() => void fil.refetch()} />
        ) : publications.length === 0 ? (
          <EtatVide icone={MessagesSquare} titre="Aucune publication pour l’instant">
            {type
              ? 'Aucune publication de ce type.'
              : 'Partagez une lecture, un avis ou une découverte pour lancer la conversation.'}
          </EtatVide>
        ) : (
          <div className="flex flex-col">
            <div className="cascade">
              {publications.map((publication) => (
                <CartePublication key={publication.id} publication={publication} espace={espace} />
              ))}
            </div>
            {fil.hasNextPage && (
              <Bouton
                variante="secondaire"
                className="mt-4 self-center"
                onClick={() => void fil.fetchNextPage()}
                enCours={fil.isFetchingNextPage}
              >
                Afficher plus
              </Bouton>
            )}
          </div>
        )}
      </div>

      <aside
        className={clsx(
          lateral ? 'flex min-w-0 flex-[1_1_300px] flex-col gap-11' : 'lg:sticky lg:top-6',
        )}
      >
        <ListeDeroulante
          libelle="Afficher"
          value={type}
          onChange={(evenement) => setType(evenement.target.value as TypePublication | '')}
        >
          <option value="">Toutes les publications</option>
          {TYPES_PUBLICATION.map((option) => (
            <option key={option.type} value={option.type}>
              {option.libelle}
            </option>
          ))}
        </ListeDeroulante>
        {lateral}
      </aside>
    </div>
  )
}
