import { clsx } from 'clsx'
import { ArrowRight, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet, useParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SquelettePage } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { ErreurApi } from '@/lib/http'
import { pluriel } from '@/lib/format'
import type { Communaute } from '@/types/api'
import { useCommunaute } from '../api'
import { ActionAdhesion } from '../components/ActionAdhesion'
import type { ContexteCommunaute } from '../contexte'
import { estProprietaire, libelleVisibilite, peut } from '../roles'

/**
 * Espace d'une communauté : charge la fiche, affiche l'en-tête et les onglets,
 * puis la page enfant. Une communauté inaccessible apparaît « introuvable »,
 * qu'elle existe ou non (aucune fuite d'information).
 */
export function EspaceCommunaute() {
  const { slug = '' } = useParams()
  const { data: communaute, isPending, isError, error, refetch } = useCommunaute(slug)

  if (isPending) return <SquelettePage libelle="Chargement du cercle…" />

  if (isError) {
    if (error instanceof ErreurApi && error.estIntrouvable) {
      return (
        <EtatVide
          icone={Users}
          titre="Communauté introuvable"
          actions={<BoutonLien to="/communautes">Mes communautés</BoutonLien>}
        >
          Elle n’existe pas, a été supprimée, ou vous n’en êtes pas membre.
        </EtatVide>
      )
    }

    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
  }

  const annee = communaute.cree_le ? new Date(communaute.cree_le).getFullYear() : null
  const sousTitre = [
    libelleVisibilite(communaute.visibilite),
    pluriel(communaute.nombre_membres, 'membre'),
    annee ? `depuis ${annee}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  if (!communaute.mon_role) {
    return <FichePublique communaute={communaute} sousTitre={sousTitre} />
  }

  const gestion = peut(communaute, 'communaute.modifier') || estProprietaire(communaute)
  const demandes = peut(communaute, 'membres.gerer_demandes')
  const moderation = (
    [
      'membres.exclure',
      'communaute.consulter_journal',
      'publications.moderer',
      'signalements.traiter',
    ] as const
  ).some((permission) => peut(communaute, permission))
  const enAttente = communaute.demandes_en_attente ?? 0
  const onglets = [
    { chemin: '', libelle: 'Fil d’actualité', fin: true },
    { chemin: 'membres', libelle: 'Membres', fin: false },
    { chemin: 'carnets', libelle: 'Carnets', fin: false },
    { chemin: 'notes', libelle: 'Notes', fin: false },
    ...(demandes
      ? [
          {
            chemin: 'demandes',
            libelle: enAttente > 0 ? `Demandes (${enAttente})` : 'Demandes',
            fin: false,
          },
        ]
      : []),
    ...(moderation ? [{ chemin: 'moderation', libelle: 'Modération', fin: false }] : []),
  ]

  return (
    <>
      <EnTeteCommunaute
        communaute={communaute}
        sousTitre={sousTitre}
        actions={
          <>
            {communaute.peut_inviter && (
              <BoutonLien to={`/communautes/${slug}/invitations`}>
                Inviter
                <ArrowRight aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
              </BoutonLien>
            )}
            {gestion && (
              <BoutonLien to={`/communautes/${slug}/parametres`} variante="secondaire">
                Paramètres
              </BoutonLien>
            )}
          </>
        }
      />

      {communaute.statut === 'fermee' && (
        <Alerte titre="Communauté fermée">
          Elle est en lecture seule pour son propriétaire et masquée aux autres membres jusqu’à sa
          réouverture.
        </Alerte>
      )}

      <nav aria-label={`Sections de ${communaute.nom}`} className="barre-onglets -mb-6 gap-7">
        {onglets.map(({ chemin, libelle, fin }) => (
          <NavLink
            key={chemin || 'fil'}
            to={`/communautes/${slug}${chemin ? `/${chemin}` : ''}`}
            end={fin}
            className={({ isActive }) =>
              clsx(
                'flex min-h-11 items-center border-b-2 text-base no-underline',
                isActive
                  ? 'border-encre font-semibold text-encre'
                  : 'border-transparent font-medium text-encre-douce hover:text-encre',
              )
            }
          >
            {libelle}
          </NavLink>
        ))}
      </nav>

      <Outlet context={{ communaute } satisfies ContexteCommunaute} />
    </>
  )
}

/** « Communauté privée · 24 membres · depuis 2025 », puis le nom en grand. */
function EnTeteCommunaute({
  communaute,
  sousTitre,
  actions,
}: {
  communaute: Communaute
  sousTitre: string
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex min-w-0 items-end gap-5">
        {communaute.image_url && (
          <Avatar
            nom={communaute.nom}
            photo={communaute.image_url}
            forme="carre"
            taille="en-tete"
          />
        )}
        <div className="min-w-0">
          <p className="etiquette text-encre-douce">{sousTitre}</p>
          <h1 className="mt-3 max-w-[14ch] titre-display text-[40px] leading-[1.02] break-words sm:text-[56px]">
            {communaute.nom}
          </h1>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  )
}

/** Présentation d'une communauté publique à un non-membre. */
function FichePublique({ communaute, sousTitre }: { communaute: Communaute; sousTitre: string }) {
  return (
    <>
      <EnTeteCommunaute communaute={communaute} sousTitre={sousTitre} />
      <Carte titre="À propos" className="max-w-3xl">
        <p className={clsx('whitespace-pre-line', !communaute.description && 'text-encre-douce')}>
          {communaute.description ?? 'Cette communauté n’a pas encore de description.'}
        </p>
      </Carte>
      <div className="flex max-w-3xl flex-col items-start gap-4">
        <Alerte className="w-full">
          {communaute.ma_demande
            ? 'Votre demande d’adhésion est en attente : un responsable va l’examiner.'
            : communaute.mode_adhesion === 'sur_invitation'
              ? 'Cette communauté accueille ses membres sur invitation. Si l’un d’eux vous a transmis un lien ou un code, utilisez-le pour la rejoindre.'
              : 'Son contenu est réservé à ses membres. Vous pouvez demander à la rejoindre.'}
        </Alerte>
        <ActionAdhesion communaute={communaute} />
      </div>
    </>
  )
}
