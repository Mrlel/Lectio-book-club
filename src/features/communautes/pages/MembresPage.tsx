import { clsx } from 'clsx'
import { Search, UserX, Users } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Bouton } from '@/components/ui/Bouton'
import { CLASSES_SAISIE, ZoneTexte } from '@/components/ui/Champ'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { dateLongue } from '@/lib/format'
import type { CodeRole, CodeRoleAttribuable, MembreCommunaute } from '@/types/api'
import { useChangerRole, useExclureMembre, useMembres } from '../api'
import type { FiltresMembres } from '../api'
import { LIBELLES_ROLES, rolesAttribuablesPar } from '../roles'
import { useCommunauteCourante } from '../contexte'

export function MembresPage() {
  const communaute = useCommunauteCourante()
  const [saisie, setSaisie] = useState('')
  const [filtres, setFiltres] = useState<FiltresMembres>({ q: '', role: '' })
  const [aExclure, setAExclure] = useState<MembreCommunaute | null>(null)
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useMembres(communaute.slug, filtres)

  const membres = data?.pages.flatMap((page) => page.data) ?? []
  const total = data?.pages[0]?.meta.total

  const rechercher = (evenement: FormEvent) => {
    evenement.preventDefault()
    setFiltres((actuels) => ({ ...actuels, q: saisie.trim() }))
  }

  return (
    <div className="flex flex-col gap-5">
      <search>
        <form onSubmit={rechercher} className="flex flex-wrap gap-2">
          <label htmlFor="recherche-membres" className="sr-only">
            Rechercher un membre
          </label>
          <div className="relative min-w-60 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-encre-douce"
            />
            <input
              id="recherche-membres"
              type="search"
              value={saisie}
              onChange={(evenement) => setSaisie(evenement.target.value)}
              placeholder="Nom ou pseudo…"
              maxLength={100}
              className={clsx(CLASSES_SAISIE, 'pl-11')}
            />
          </div>
          <label htmlFor="filtre-role" className="sr-only">
            Filtrer par rôle
          </label>
          <select
            id="filtre-role"
            value={filtres.role}
            onChange={(evenement) =>
              setFiltres((actuels) => ({
                ...actuels,
                role: evenement.target.value as CodeRole | '',
              }))
            }
            className={clsx(CLASSES_SAISIE, 'w-auto font-medium')}
          >
            <option value="">Tous les rôles</option>
            {(Object.keys(LIBELLES_ROLES) as CodeRole[]).map((code) => (
              <option key={code} value={code}>
                {LIBELLES_ROLES[code]}
              </option>
            ))}
          </select>
          <Bouton type="submit" variante="secondaire">
            Rechercher
          </Bouton>
        </form>
      </search>

      {isPending ? (
        <SqueletteListe avecVignette libelle="Chargement des membres…" />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : membres.length === 0 ? (
        <EtatVide icone={Users} titre="Aucun membre trouvé">
          Modifiez la recherche ou le filtre de rôle.
        </EtatVide>
      ) : (
        <section aria-labelledby="titre-membres" className="rounded-xs border border-ligne bg-fond">
          <h2 id="titre-membres" className="sr-only">
            Liste des membres
          </h2>
          {total !== undefined && (
            <p className="border-b border-ligne px-5 py-3 text-[13px] text-encre-douce">
              {total} résultat{total > 1 ? 's' : ''}
            </p>
          )}
          <ul className="cascade">
            {membres.map((membre) => (
              <LigneMembre key={membre.id} membre={membre} onExclure={() => setAExclure(membre)} />
            ))}
          </ul>
        </section>
      )}

      {hasNextPage && (
        <Bouton
          variante="secondaire"
          className="self-center"
          onClick={() => void fetchNextPage()}
          enCours={isFetchingNextPage}
        >
          Afficher plus
        </Bouton>
      )}

      <ModaleExclusion membre={aExclure} onFermer={() => setAExclure(null)} />
    </div>
  )
}

function LigneMembre({ membre, onExclure }: { membre: MembreCommunaute; onExclure: () => void }) {
  const communaute = useCommunauteCourante()
  const changement = useChangerRole(communaute.slug)
  const idRole = useId()
  const roles = rolesAttribuablesPar(communaute.mon_role?.code)

  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-ligne px-5 py-3.5 first:border-t-0">
      <Avatar nom={membre.utilisateur.nom} photo={membre.utilisateur.photo_url} />
      <div className="min-w-40 flex-1">
        <p className="font-semibold">
          {membre.utilisateur.nom}
          {membre.est_moi && <span className="font-normal text-encre-douce"> (vous)</span>}
        </p>
        <p className="text-[13px] text-encre-douce">
          @{membre.utilisateur.pseudo} · membre depuis le {dateLongue(membre.rejoint_le)}
        </p>
      </div>

      {membre.actions.changer_role && roles.length > 0 ? (
        <div className="flex flex-col items-end gap-1">
          <label htmlFor={idRole} className="sr-only">
            Rôle de {membre.utilisateur.nom}
          </label>
          <select
            id={idRole}
            value={membre.role.code}
            disabled={changement.isPending}
            onChange={(evenement) =>
              changement.mutate({
                membreId: membre.id,
                role: evenement.target.value as CodeRoleAttribuable,
              })
            }
            className={clsx(CLASSES_SAISIE, 'champ-compact w-auto text-sm')}
          >
            {!roles.includes(membre.role.code as CodeRoleAttribuable) && (
              <option value={membre.role.code} disabled>
                {membre.role.libelle}
              </option>
            )}
            {roles.map((code) => (
              <option key={code} value={code}>
                {LIBELLES_ROLES[code]}
              </option>
            ))}
          </select>
          {changement.isError && (
            <span role="alert" className="text-[13px] text-danger">
              {changement.error.message}
            </span>
          )}
        </div>
      ) : (
        <Badge ton={membre.role.code === 'membre' ? 'neutre' : 'plein'}>
          {membre.role.libelle}
        </Badge>
      )}

      {membre.actions.exclure && (
        <Bouton
          variante="fantome"
          onClick={onExclure}
          className="min-h-10 px-3 text-sm"
          aria-label={`Exclure ${membre.utilisateur.nom}`}
        >
          <UserX aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
          <span className="hidden sm:inline">Exclure</span>
        </Bouton>
      )}
    </li>
  )
}

function ModaleExclusion({
  membre,
  onFermer,
}: {
  membre: MembreCommunaute | null
  onFermer: () => void
}) {
  const communaute = useCommunauteCourante()
  const exclusion = useExclureMembre(communaute.slug)
  const [motif, setMotif] = useState('')

  const fermer = () => {
    setMotif('')
    exclusion.reset()
    onFermer()
  }

  return (
    <Modale
      ouverte={membre !== null}
      onFermer={fermer}
      titre={`Exclure ${membre?.utilisateur.nom ?? ''} ?`}
      description="Ce membre perdra immédiatement l’accès à la communauté. Cette action est journalisée."
      actions={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton
            variante="danger"
            enCours={exclusion.isPending}
            onClick={() =>
              membre &&
              exclusion.mutate({ membreId: membre.id, motif: motif.trim() }, { onSuccess: fermer })
            }
          >
            Exclure
          </Bouton>
        </>
      }
    >
      {exclusion.isError && <Alerte ton="erreur">{exclusion.error.message}</Alerte>}
      <ZoneTexte
        libelle="Motif"
        facultatif
        aide="Conservé avec la fiche du membre exclu ; il ne lui est pas envoyé."
        rows={3}
        maxLength={255}
        value={motif}
        onChange={(evenement) => setMotif(evenement.target.value)}
      />
    </Modale>
  )
}
