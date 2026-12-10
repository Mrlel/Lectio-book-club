import { BookA, PenLine } from 'lucide-react'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import { dureeLisible, jourCalendaire, pluriel } from '@/lib/format'
import type { Seance } from '@/types/api'
import { plagePages } from '../libelles'

/**
 * Une séance dans une liste. `contexte` indique ce que la liste fixe déjà :
 * dans un carnet on rappelle le livre, sur un livre on rappelle le carnet.
 */
export function CarteSeance({
  seance,
  contexte,
  modifiable,
}: {
  seance: Seance
  contexte: 'carnet' | 'livre'
  modifiable: boolean
}) {
  const plage = plagePages(seance.page_debut, seance.page_fin)
  const horaire =
    seance.heure_debut && seance.heure_fin ? `${seance.heure_debut} – ${seance.heure_fin}` : null

  return (
    <article className="flex gap-4 border-b border-ligne py-4 first:pt-0 last:border-b-0 last:pb-0">
      {contexte === 'carnet' && (
        <Couverture livre={seance.livre} largeur={44} className="mt-1 self-start" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="titre-display text-lg first-letter:uppercase">
            {jourCalendaire(seance.date_lecture)}
          </h3>
          {modifiable && (
            <div className="flex flex-wrap gap-x-4">
              <Link
                to={`/vocabulaire/nouveau?livre=${seance.livre.id}&seance=${seance.id}`}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm"
                aria-label={`Ajouter un mot rencontré le ${jourCalendaire(seance.date_lecture)}`}
              >
                <BookA aria-hidden="true" className="size-4" /> Ajouter un mot
              </Link>
              <Link
                to={`/seances/${seance.id}/modifier`}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm"
                aria-label={`Modifier la séance du ${jourCalendaire(seance.date_lecture)}`}
              >
                <PenLine aria-hidden="true" className="size-4" /> Modifier
              </Link>
            </div>
          )}
        </div>
        <p className="text-[14px] text-encre-douce">
          {contexte === 'carnet' ? (
            seance.livre.entree_id ? (
              <Link to={`/bibliotheque/${seance.livre.entree_id}`} className="font-medium">
                {seance.livre.titre}
              </Link>
            ) : (
              <span className="font-medium text-encre">{seance.livre.titre}</span>
            )
          ) : (
            seance.carnet && (
              <Link to={`/carnets/${seance.carnet.id}`} className="font-medium">
                {seance.carnet.titre}
              </Link>
            )
          )}
          {' · '}
          {[plage, pluriel(seance.pages_lues, 'page'), dureeLisible(seance.duree_minutes), horaire]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {seance.ressenti && (
          <p>
            <Badge ton="accent">{seance.ressenti}</Badge>
          </p>
        )}
        {seance.resume && <p className="leading-relaxed whitespace-pre-line">{seance.resume}</p>}
        {seance.notes_complementaires && (
          <details className="text-[14px]">
            <summary className="cursor-pointer text-encre-douce">Notes complémentaires</summary>
            <p className="mt-1.5 whitespace-pre-line">{seance.notes_complementaires}</p>
          </details>
        )}
      </div>
    </article>
  )
}
