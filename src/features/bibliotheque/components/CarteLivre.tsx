import { Link } from 'react-router'
import { Badge } from '@/components/ui/Badge'
import type { EntreeBibliotheque } from '@/types/api'
import { usePrechargerEntree } from '../api'
import { libelleStatut, nomsAuteurs, tonStatut } from '../libelles'

/**
 * Livre de la bibliothèque (maquette : fiche typographique) : titre, auteur,
 * filet de progression et état. La couverture n'apparaît que si elle a été
 * téléversée.
 */
export function CarteLivre({ entree }: { entree: EntreeBibliotheque }) {
  const { livre } = entree
  const precharger = usePrechargerEntree()
  const progression = entree.statut === 'termine' ? 100 : (entree.progression ?? 0)

  return (
    <article className="flex min-w-0 flex-col items-start gap-2.5">
      <Link
        to={`/bibliotheque/${entree.id}`}
        onPointerEnter={() => precharger(entree.id)}
        onFocus={() => precharger(entree.id)}
        className="group flex w-full flex-col items-start gap-2.5 text-encre hover:text-encre"
      >
        {livre.couverture_url && (
          <img
            src={livre.couverture_url}
            alt=""
            loading="lazy"
            className="aspect-[2/3] w-full max-w-36 bg-fond-doux object-cover"
          />
        )}
        <h2 className="text-[17px] leading-tight font-semibold tracking-[-0.01em] group-hover:text-accent">
          {livre.titre}
        </h2>
      </Link>
      <p className="-mt-1.5 text-sm text-encre-douce">{nomsAuteurs(livre.auteurs)}</p>
      <progress
        max={100}
        value={progression}
        aria-label={`Progression de ${livre.titre}`}
        className="block h-[3px] w-full appearance-none overflow-hidden bg-piste [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-piste [&::-webkit-progress-value]:bg-accent"
      />
      <Badge ton={tonStatut(entree.statut)}>
        {libelleStatut(entree.statut)}
        {entree.statut === 'en_cours' && entree.progression !== null && (
          <span className="text-encre-douce"> · {entree.progression} %</span>
        )}
      </Badge>
    </article>
  )
}
