import { useState } from 'react'
import { BoutonLien } from '@/components/ui/Bouton'
import { SqueletteExercice } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { pluriel } from '@/lib/format'
import { useExercices, useReviser } from '../api'
import { ExerciceRevision } from './ExerciceRevision'

/** Révision du jour en cartes mémoire, dans la colonne de la page Vocabulaire. */
export function RevisionRapide() {
  const exercices = useExercices('carte_memoire', 10)
  const revision = useReviser()
  const [index, setIndex] = useState(0)

  if (exercices.isPending) return <SqueletteExercice />
  if (exercices.isError) {
    return (
      <ErreurChargement
        message={exercices.error.message}
        onReessayer={() => void exercices.refetch()}
      />
    )
  }

  const { data, meta } = exercices.data
  const exercice = data[index]
  const total = Math.max(meta.a_revoir, data.length)

  if (!exercice) {
    return (
      <div className="flex min-h-56 flex-col justify-between gap-5 bg-fond-doux p-7">
        <p className="titre-display text-[28px]">
          {data.length > 0 ? 'Série terminée.' : 'Rien à revoir pour l’instant.'}
        </p>
        <p className="text-encre-douce">
          {data.length > 0
            ? 'Les mots oubliés reviendront dans quelques minutes, les autres plus tard.'
            : 'Chaque mot revient au moment où vous risquez de l’oublier.'}
        </p>
        {data.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => {
                setIndex(0)
                void exercices.refetch()
              }}
              className="font-semibold underline"
            >
              Vérifier s’il en reste
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ExerciceRevision
        key={`${exercice.mot_vocabulaire_id}-${index}`}
        compacte
        exercice={exercice}
        position={index + 1}
        total={total}
        enCours={revision.isPending}
        onRepondre={(reponse) => revision.mutateAsync(reponse)}
        onSuivant={() => setIndex((actuel) => actuel + 1)}
      />
      <BoutonLien to="/vocabulaire/revision" variante="secondaire">
        Exercices variés · {pluriel(meta.a_revoir, 'mot')}
      </BoutonLien>
    </div>
  )
}
