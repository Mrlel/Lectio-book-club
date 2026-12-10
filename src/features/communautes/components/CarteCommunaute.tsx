import { Globe, Lock } from 'lucide-react'
import { Link } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { pluriel } from '@/lib/format'
import { libelleVisibilite } from '../roles'
import { ActionAdhesion } from './ActionAdhesion'
import type { CommunautePublique, RoleResume, StatutCommunaute } from '@/types/api'

interface CarteCommunauteProps {
  communaute:
    CommunautePublique | (Omit<CommunautePublique, 'cree_le'> & { statut?: StatutCommunaute })
  role?: RoleResume
}

/** Résumé d'une communauté dans une grille ; toute la carte est cliquable. */
export function CarteCommunaute({ communaute, role }: CarteCommunauteProps) {
  const Icone = communaute.visibilite === 'privee' ? Lock : Globe
  const fermee = 'statut' in communaute && communaute.statut === 'fermee'

  return (
    <article className="group relative flex flex-col gap-3 border-t border-encre pt-3">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1.5 etiquette text-encre-douce">
          <Icone aria-hidden="true" className="size-3" strokeWidth={1.8} />
          {libelleVisibilite(communaute.visibilite)} ·{' '}
          {pluriel(communaute.nombre_membres, 'membre')}
        </p>
        <div className="flex shrink-0 gap-3">
          {fermee && <span className="etiquette text-encre-douce">Fermée</span>}
          {role && <span className="etiquette text-encre">{role.libelle}</span>}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Avatar nom={communaute.nom} photo={communaute.image_url} forme="carre" taille="moyenne" />
        <h3 className="min-w-0 titre-display text-[28px] leading-[1.08]">
          <Link
            to={`/communautes/${communaute.slug}`}
            className="text-encre no-underline group-hover:text-accent after:absolute after:inset-0"
          >
            {communaute.nom}
          </Link>
        </h3>
      </div>
      {communaute.description && (
        <p className="line-clamp-3 font-lecture text-[17px] leading-normal text-encre-douce">
          {communaute.description}
        </p>
      )}
      {'est_membre' in communaute && communaute.est_membre && !role && (
        <p className="etiquette text-encre">Vous en êtes membre</p>
      )}
      {!role && 'cree_le' in communaute && (
        <div className="relative z-10 mt-auto pt-1">
          <ActionAdhesion communaute={communaute} compacte />
        </div>
      )}
    </article>
  )
}
