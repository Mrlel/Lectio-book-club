import { Link } from 'react-router'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import { Badge } from '@/components/ui/Badge'
import type { MotVocabulaire } from '@/types/api'
import { abregeNature, statutMot } from '../libelles'

/** Un mot dans la liste (maquette « Vocabulaire »). */
export function LigneMot({ mot }: { mot: MotVocabulaire }) {
  const statut = statutMot(mot.statut)
  const origine = [mot.livre?.titre, mot.page !== null ? `p. ${mot.page}` : null]
    .filter(Boolean)
    .join(' · ')

  return (
    <article className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 border-t border-ligne py-6.5">
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-baseline gap-3">
          <h3 className="max-w-full min-w-0 text-[28px] leading-tight font-semibold tracking-[-0.04em] [overflow-wrap:anywhere] hyphens-auto sm:text-[34px]">
            {mot.mot}
          </h3>
          {abregeNature(mot.nature_grammaticale) && (
            <span className="font-lecture text-encre-douce italic">
              {abregeNature(mot.nature_grammaticale)}
            </span>
          )}
        </div>
        <p className="mt-2 font-lecture text-lg leading-normal">{mot.definition}</p>
        {mot.exemple && (
          <p className="mt-1.5 font-lecture text-encre-douce italic">« {mot.exemple} »</p>
        )}
        {(mot.synonymes.length > 0 || mot.antonymes.length > 0) && (
          <p className="mt-1.5 text-[15px] text-encre-douce">
            {mot.synonymes.length > 0 && <>Syn. {mot.synonymes.join(', ')}</>}
            {mot.synonymes.length > 0 && mot.antonymes.length > 0 && ' · '}
            {mot.antonymes.length > 0 && <>Ant. {mot.antonymes.join(', ')}</>}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {origine && (
            <span className="inline-flex items-center gap-2 etiquette text-encre-douce">
              {mot.livre && <Couverture livre={mot.livre} largeur={20} />}
              {origine}
            </span>
          )}
          <Link
            to={`/vocabulaire/${mot.id}/modifier`}
            className="etiquette text-encre-douce"
            aria-label={`Modifier « ${mot.mot} »`}
          >
            Modifier
          </Link>
        </div>
      </div>
      <div>
        <Badge ton={statut.ton}>{statut.libelle}</Badge>
      </div>
    </article>
  )
}
