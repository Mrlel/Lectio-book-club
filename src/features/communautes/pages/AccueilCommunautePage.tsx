import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Bouton } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { Modale } from '@/components/ui/Modale'
import { FilPublications } from '@/features/publications/components/FilPublications'
import { dateLongue, pluriel } from '@/lib/format'
import { useInvitations, useMembres, useQuitterCommunaute } from '../api'
import { estProprietaire, peut } from '../roles'
import { useCommunauteCourante } from '../contexte'

/**
 * Accueil d'une communauté (maquette « Communauté ») : le fil d'actualité,
 * et sur le côté les membres, l'invitation, les demandes et « À propos ».
 */
export function AccueilCommunautePage() {
  const communaute = useCommunauteCourante()

  return (
    <FilPublications
      espace={communaute.slug}
      peutPublier={peut(communaute, 'publications.publier') && communaute.statut !== 'fermee'}
      lateral={
        <>
          <ApercuMembres />
          {(communaute.peut_inviter || peut(communaute, 'membres.gerer_demandes')) && (
            <Invitation />
          )}
          <APropos />
        </>
      }
    />
  )
}

function ApercuMembres() {
  const communaute = useCommunauteCourante()
  const { data, isPending, isError, error, refetch } = useMembres(communaute.slug)
  const membres = data?.pages[0]?.data.slice(0, 5) ?? []

  return (
    <Carte titre="Membres" aparte={communaute.nombre_membres}>
      {isPending ? (
        <SqueletteListe nombre={3} avecVignette libelle="Chargement des membres…" />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : (
        <ul className="-mt-2.5">
          {membres.map((membre) => (
            <li key={membre.id} className="flex items-center gap-3 border-t border-ligne py-2.5">
              <Avatar
                nom={membre.utilisateur.nom}
                photo={membre.utilisateur.photo_url}
                taille="petite"
              />
              <span className="min-w-0 flex-1 truncate font-medium">{membre.utilisateur.nom}</span>
              <span className="etiquette text-encre-douce">{membre.role.libelle}</span>
            </li>
          ))}
        </ul>
      )}
      <Link
        to={`/communautes/${communaute.slug}/membres`}
        className="mt-3 inline-block font-semibold"
      >
        Voir tous les membres
      </Link>
    </Carte>
  )
}

/** Les invitations actives et les demandes en attente, en raccourci. */
function Invitation() {
  const communaute = useCommunauteCourante()
  const invitations = useInvitations(communaute.slug)
  const actives = invitations.data?.length ?? 0
  const enAttente = communaute.demandes_en_attente ?? 0

  return (
    <Carte titre="Invitation">
      <div className="flex flex-col gap-3.5">
        {communaute.peut_inviter && (
          <Link
            to={`/communautes/${communaute.slug}/invitations`}
            className="flex items-center justify-between gap-3 rounded-controle border border-encre px-3.5 py-3 text-encre no-underline hover:border-accent hover:text-accent"
          >
            <span className="font-semibold">Inviter des lecteurs</span>
            <span className="etiquette text-encre-douce">
              {invitations.isPending
                ? '…'
                : actives > 0
                  ? `${pluriel(actives, 'lien actif', 'liens actifs')}`
                  : 'Lien ou pseudo'}
            </span>
          </Link>
        )}
        {peut(communaute, 'membres.gerer_demandes') && (
          <Link
            to={`/communautes/${communaute.slug}/demandes`}
            className="flex min-h-11 items-center justify-between gap-3 text-encre no-underline hover:text-accent"
          >
            <span className="etiquette">Demandes en attente</span>
            <span
              className={
                enAttente > 0
                  ? 'bg-accent px-[7px] py-0.5 font-mono text-[11px] text-white'
                  : 'etiquette text-encre-douce'
              }
            >
              {enAttente}
            </span>
          </Link>
        )}
      </div>
    </Carte>
  )
}

function APropos() {
  const communaute = useCommunauteCourante()

  return (
    <Carte titre="À propos">
      <p className={communaute.description ? 'whitespace-pre-line' : 'text-encre-douce'}>
        {communaute.description ?? 'Cette communauté n’a pas encore de description.'}
      </p>
      <p className="mt-3 text-[13px] text-encre-douce">
        Vous en êtes {communaute.mon_role?.libelle.toLowerCase()}
        {communaute.cree_le && ` · créée le ${dateLongue(communaute.cree_le)}`}.
      </p>
      {estProprietaire(communaute) ? (
        <p className="mt-3 text-[13px] text-encre-douce">
          Pour quitter la communauté, transférez d’abord sa propriété à un autre membre depuis les
          paramètres.
        </p>
      ) : (
        <QuitterCommunaute />
      )}
    </Carte>
  )
}

function QuitterCommunaute() {
  const communaute = useCommunauteCourante()
  const quitter = useQuitterCommunaute(communaute.slug)
  const navigate = useNavigate()
  const [ouverte, setOuverte] = useState(false)

  return (
    <>
      <Bouton variante="fantome" className="mt-2 -ml-3" onClick={() => setOuverte(true)}>
        Quitter la communauté
      </Bouton>
      <Modale
        ouverte={ouverte}
        onFermer={() => setOuverte(false)}
        titre="Quitter la communauté ?"
        description={`Vous n’aurez plus accès à « ${communaute.nom} ». Pour y revenir, il faudra être invité de nouveau.`}
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setOuverte(false)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={quitter.isPending}
              onClick={() =>
                quitter.mutate(undefined, {
                  onSuccess: () => navigate('/communautes', { replace: true }),
                })
              }
            >
              Quitter
            </Bouton>
          </>
        }
      >
        {quitter.isError && <Alerte ton="erreur">{quitter.error.message}</Alerte>}
      </Modale>
    </>
  )
}
