import { History, PenLine, Pause, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { Modale } from '@/components/ui/Modale'
import type { Objectif } from '@/types/api'
import { useModifierObjectif, useSupprimerObjectif } from '../api'
import {
  libellePeriode,
  PERIODES_OBJECTIF,
  phraseObjectif,
  TYPES_OBJECTIF,
  valeurLisible,
} from '../libelles'
import { EtatObjectif } from './EtatObjectif'
import { ModaleObjectif } from './ModaleObjectif'

const ACTION =
  'inline-flex min-h-10 items-center gap-1.5 px-2 text-[13px] text-encre-douce hover:text-encre disabled:opacity-60'

/** Progression d'un objectif sur la période en cours. */
export function JaugeObjectif({ objectif }: { objectif: Objectif }) {
  const courante = objectif.courante
  if (!courante) return null

  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="titre-display text-[34px] leading-none">
          {valeurLisible(objectif.type, courante.valeur)}
        </span>
        <span className="text-encre-douce">
          sur {valeurLisible(objectif.type, courante.cible)}{' '}
          {objectif.termine
            ? libellePeriode(objectif.periode, courante.debut, courante.fin)
            : PERIODES_OBJECTIF[objectif.periode].courante}
        </span>
      </p>
      <progress
        max={100}
        value={courante.pourcentage}
        aria-label={`${phraseObjectif(objectif)} : ${courante.pourcentage} %`}
        className="block h-1.5 w-full appearance-none overflow-hidden bg-piste [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-piste [&::-webkit-progress-value]:bg-accent"
      />
    </div>
  )
}

export function CarteObjectif({ objectif }: { objectif: Objectif }) {
  const [edition, setEdition] = useState(false)
  const [aSupprimer, setASupprimer] = useState(false)
  const modification = useModifierObjectif()

  return (
    <article
      aria-label={phraseObjectif(objectif)}
      className="flex flex-col gap-4 border-t border-encre pt-3"
    >
      <header className="flex flex-col gap-1">
        <p className="etiquette text-encre-douce">{TYPES_OBJECTIF[objectif.type].libelle}</p>
        <h3 className="text-[20px] font-semibold">{phraseObjectif(objectif)}</h3>
      </header>
      <JaugeObjectif objectif={objectif} />
      <EtatObjectif objectif={objectif} />
      {modification.isError && <Alerte ton="erreur">{modification.error.message}</Alerte>}

      <div className="-ml-2 flex flex-wrap items-center">
        <Link to={`/objectifs/${objectif.id}`} className={ACTION}>
          <History aria-hidden="true" className="size-4" /> Historique
        </Link>
        {!objectif.termine && (
          <button type="button" className={ACTION} onClick={() => setEdition(true)}>
            <PenLine aria-hidden="true" className="size-4" /> Modifier
          </button>
        )}
        {!objectif.termine && (
          <button
            type="button"
            className={ACTION}
            disabled={modification.isPending}
            onClick={() => modification.mutate({ id: objectif.id, actif: !objectif.actif })}
          >
            {objectif.actif ? (
              <Pause aria-hidden="true" className="size-4" />
            ) : (
              <Play aria-hidden="true" className="size-4" />
            )}
            {objectif.actif ? 'Mettre en pause' : 'Reprendre'}
          </button>
        )}
        <button type="button" className={ACTION} onClick={() => setASupprimer(true)}>
          <Trash2 aria-hidden="true" className="size-4" /> Supprimer
        </button>
      </div>

      {edition && <ModaleObjectif ouverte objectif={objectif} onFermer={() => setEdition(false)} />}
      <ModaleSuppression
        objectif={objectif}
        ouverte={aSupprimer}
        onFermer={() => setASupprimer(false)}
      />
    </article>
  )
}

function ModaleSuppression({
  objectif,
  ouverte,
  onFermer,
}: {
  objectif: Objectif
  ouverte: boolean
  onFermer: () => void
}) {
  const suppression = useSupprimerObjectif()

  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre="Supprimer cet objectif ?"
      description="Son historique sera effacé. Vos séances, livres et mots ne changent pas. Pour l’arrêter sans rien perdre, mettez-le plutôt en pause."
      actions={
        <>
          <Bouton variante="secondaire" onClick={onFermer}>
            Annuler
          </Bouton>
          <Bouton
            variante="danger"
            enCours={suppression.isPending}
            onClick={() => suppression.mutate(objectif.id, { onSuccess: onFermer })}
          >
            Supprimer
          </Bouton>
        </>
      }
    >
      {suppression.isError && <Alerte ton="erreur">{suppression.error.message}</Alerte>}
    </Modale>
  )
}
