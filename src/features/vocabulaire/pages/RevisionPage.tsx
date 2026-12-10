import { ArrowLeft, BookA } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { SqueletteExercice } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { OngletsFiltre } from '@/components/ui/Filtres'
import { pluriel } from '@/lib/format'
import type { ModeRevision } from '../api'
import { useExercices, useReviser } from '../api'
import { ExerciceRevision } from '../components/ExerciceRevision'
import { MODES_REVISION } from '../libelles'

/** Séance de révision : une série d'exercices sur les mots à revoir. */
export function RevisionPage() {
  const [parametres, setParametres] = useSearchParams()
  const demande = parametres.get('mode')
  const mode: ModeRevision = MODES_REVISION.some((m) => m.code === demande)
    ? (demande as ModeRevision)
    : 'melange'

  return (
    <>
      <Link to="/vocabulaire" className="inline-flex items-center gap-1.5 self-start etiquette">
        <ArrowLeft aria-hidden="true" className="size-3.5" /> Vocabulaire
      </Link>
      <EnTetePage surtitre="Vocabulaire" titre="Révision" />
      <OngletsFiltre
        legende="Type d’exercice"
        valeur={mode}
        onChange={(code) =>
          setParametres(code === 'melange' ? {} : { mode: code }, { replace: true })
        }
        options={MODES_REVISION.map(({ code, libelle }) => ({ code, libelle }))}
      />
      <Serie key={mode} mode={mode} />
    </>
  )
}

function Serie({ mode }: { mode: ModeRevision }) {
  const exercices = useExercices(mode, 10)
  const revision = useReviser()
  const [index, setIndex] = useState(0)
  const [reussites, setReussites] = useState(0)

  if (exercices.isPending) return <SqueletteExercice />
  if (exercices.isError) {
    return (
      <ErreurChargement
        message={exercices.error.message}
        onReessayer={() => void exercices.refetch()}
      />
    )
  }

  const { data } = exercices.data
  const exercice = data[index]
  const aide = MODES_REVISION.find((m) => m.code === mode)?.aide

  if (data.length === 0) {
    return (
      <EtatVide
        icone={BookA}
        titre="Rien à revoir pour l’instant"
        actions={
          <BoutonLien to="/vocabulaire" variante="secondaire">
            Mon vocabulaire
          </BoutonLien>
        }
      >
        Chaque mot revient au moment où vous risquez de l’oublier. Ajoutez des mots ou revenez plus
        tard.
      </EtatVide>
    )
  }

  if (!exercice) {
    return (
      <section
        aria-live="polite"
        className="flex max-w-2xl flex-col items-start gap-6 border-t border-encre pt-6"
      >
        <p className="etiquette text-encre-douce">Série terminée</p>
        <p className="titre-display text-[44px] sm:text-[56px]">
          {reussites} / {data.length}
        </p>
        <p className="font-lecture text-xl">
          {reussites === data.length
            ? 'Sans faute. Ces mots reviendront dans quelques jours.'
            : `${pluriel(data.length - reussites, 'mot')} à retravailler : ils reviendront dans quelques minutes.`}
        </p>
        <div className="flex flex-wrap gap-3">
          <Bouton
            onClick={() => {
              setIndex(0)
              setReussites(0)
              void exercices.refetch()
            }}
          >
            Nouvelle série
          </Bouton>
          <BoutonLien to="/vocabulaire" variante="secondaire">
            Mon vocabulaire
          </BoutonLien>
        </div>
      </section>
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {aide && <p className="text-encre-douce">{aide}</p>}
      <ExerciceRevision
        key={`${exercice.mot_vocabulaire_id}-${index}`}
        exercice={exercice}
        position={index + 1}
        total={data.length}
        enCours={revision.isPending}
        onRepondre={(reponse) => revision.mutateAsync(reponse)}
        onSuivant={(reussie) => {
          if (reussie) setReussites((nombre) => nombre + 1)
          setIndex((actuel) => actuel + 1)
        }}
      />
    </div>
  )
}
