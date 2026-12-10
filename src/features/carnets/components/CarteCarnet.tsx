import { Archive, Lock, Users } from 'lucide-react'
import { Link } from 'react-router'
import { dureeLisible, ilYA, pluriel } from '@/lib/format'
import type { Carnet } from '@/types/api'
import { COULEUR_PAR_DEFAUT } from '../couleurs'

/**
 * Carnet dans une liste, dessiné comme un vrai carnet : couverture à sa
 * couleur, reliure, élastique et étiquette de papier portant le titre ;
 * dessous, ce qu'il contient et avec qui il est partagé.
 */
export function CarteCarnet({ carnet }: { carnet: Carnet }) {
  const stats = carnet.statistiques
  const contenu =
    stats && stats.seances > 0
      ? [
          pluriel(stats.seances, 'séance'),
          dureeLisible(stats.minutes),
          stats.pages > 0 ? pluriel(stats.pages, 'page') : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : 'Aucune séance pour l’instant'

  return (
    <article className="group relative flex h-full flex-col gap-4">
      <div
        className="relative flex aspect-[5/4] items-center overflow-hidden rounded-[3px_14px_14px_3px] py-10 pr-14 pl-7 shadow-[0_1px_2px_rgb(15_15_16/0.12),0_14px_28px_-18px_rgb(15_15_16/0.55)] transition-[translate,box-shadow] duration-300 ease-out group-focus-within:-translate-y-1 group-hover:-translate-y-1 group-hover:shadow-[0_2px_4px_rgb(15_15_16/0.12),0_22px_36px_-18px_rgb(15_15_16/0.6)]"
        style={{ backgroundColor: carnet.couleur ?? COULEUR_PAR_DEFAUT }}
      >
        {/* Grain léger, reliure et élastique : décoratifs. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/0.10),transparent_45%,rgb(0_0_0/0.12))]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-3.5 bg-[linear-gradient(90deg,rgb(0_0_0/0.35),rgb(0_0_0/0.12)_70%,rgb(255_255_255/0.08))]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-0 right-7 w-[7px] bg-black/35 shadow-[1px_0_0_rgb(255_255_255/0.12)]"
        />

        <p className="absolute top-3.5 left-7 flex items-center gap-1.5 etiquette text-white/80">
          {carnet.archive_le ? (
            <>
              <Archive aria-hidden="true" className="size-3" /> Archivé
            </>
          ) : carnet.communaute ? (
            <>
              <Users aria-hidden="true" className="size-3" /> Partagé
            </>
          ) : (
            <>
              <Lock aria-hidden="true" className="size-3" /> Privé
            </>
          )}
        </p>

        {/* Étiquette de papier collée sur la couverture. */}
        <div className="w-full rounded-[3px] bg-[#FBF8F1] px-4 py-3.5 shadow-[0_1px_0_rgb(0_0_0/0.06),0_4px_10px_-6px_rgb(0_0_0/0.4)]">
          <h2 className="line-clamp-3 font-lecture text-[19px] leading-snug text-encre">
            <Link
              to={`/carnets/${carnet.id}`}
              className="text-encre no-underline group-hover:text-accent after:absolute after:inset-0 after:rounded-[3px_14px_14px_3px]"
            >
              {carnet.titre}
            </Link>
          </h2>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 px-0.5">
        <p className="etiquette text-encre">{contenu}</p>
        {carnet.description && (
          <p className="line-clamp-2 text-[15px] text-encre-douce">{carnet.description}</p>
        )}
        <p className="mt-auto text-[13px] text-encre-douce">
          {carnet.communaute ? (
            <span className="font-medium text-accent">{carnet.communaute.nom}</span>
          ) : (
            'Rien que pour vous'
          )}
          {carnet.auteur && (
            <>
              {' · '}
              <span>par {carnet.auteur.nom}</span>
            </>
          )}
          {' · '}
          <span>modifié {ilYA(carnet.modifie_le)}</span>
        </p>
      </div>
    </article>
  )
}
