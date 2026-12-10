import { InvitationsRecues } from '@/features/notifications/components/InvitationsRecues'
import { clsx } from 'clsx'
import { Compass, KeyRound, Plus, Search, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { CLASSES_SAISIE } from '@/components/ui/Champ'
import { SqueletteCartes, SqueletteListe } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { useDecouverte, useMesCommunautes } from '../api'
import { CarteCommunaute } from '../components/CarteCommunaute'

const GRILLE = 'grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-x-10 gap-y-11'

export function CommunautesPage() {
  const [parametres] = useSearchParams()
  const decouvrir = parametres.get('onglet') === 'decouvrir'

  return (
    <>
      <EnTetePage
        titre="Communautés"
        sousTitre="Chaque communauté est un espace distinct : ce qui s’y partage y reste."
        actions={
          <>
            <BoutonLien
              to="/rejoindre"
              variante="secondaire"
              icone={<KeyRound aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
            >
              J’ai un code
            </BoutonLien>
            <BoutonLien
              to="/nouvelle-communaute"
              icone={<Plus aria-hidden="true" className="size-4.5" />}
            >
              Créer une communauté
            </BoutonLien>
          </>
        }
      />

      {!decouvrir && <InvitationsRecues />}

      <nav aria-label="Listes de communautés" className="barre-onglets gap-1">
        {[
          { libelle: 'Mes communautés', lien: '/communautes', actif: !decouvrir },
          { libelle: 'Découvrir', lien: '/communautes?onglet=decouvrir', actif: decouvrir },
        ].map(({ libelle, lien, actif }) => (
          <Link
            key={lien}
            to={lien}
            aria-current={actif ? 'page' : undefined}
            className={clsx(
              'flex min-h-11 items-center border-b-2 px-3 font-medium',
              actif
                ? 'border-accent text-accent'
                : 'border-transparent text-encre-douce hover:text-encre',
            )}
          >
            {libelle}
          </Link>
        ))}
      </nav>

      {decouvrir ? <Decouverte /> : <MesCommunautes />}
    </>
  )
}

function MesCommunautes() {
  const { data, isPending, isError, error, refetch } = useMesCommunautes()

  if (isPending) return <SqueletteCartes nombre={3} libelle="Chargement de vos cercles…" />
  if (isError)
    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />

  if (data.length === 0) {
    return (
      <EtatVide
        icone={Users}
        titre="Vous n’avez encore rejoint aucune communauté"
        actions={
          <BoutonLien to="/communautes?onglet=decouvrir" variante="secondaire">
            Découvrir des communautés
          </BoutonLien>
        }
      >
        Créez la vôtre, ou parcourez les communautés publiques.
      </EtatVide>
    )
  }

  return (
    <div className={GRILLE}>
      {data.map((communaute) => (
        <CarteCommunaute key={communaute.id} communaute={communaute} role={communaute.mon_role} />
      ))}
    </div>
  )
}

function Decouverte() {
  const [saisie, setSaisie] = useState('')
  const [recherche, setRecherche] = useState('')
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useDecouverte(recherche)

  const rechercher = (evenement: FormEvent) => {
    evenement.preventDefault()
    setRecherche(saisie.trim())
  }

  const communautes = data?.pages.flatMap((page) => page.data) ?? []

  return (
    <div className="flex flex-col gap-5">
      <search>
        <form onSubmit={rechercher} className="flex max-w-xl gap-2">
          <label htmlFor="recherche-communautes" className="sr-only">
            Rechercher une communauté
          </label>
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-encre-douce"
            />
            <input
              id="recherche-communautes"
              type="search"
              value={saisie}
              onChange={(evenement) => setSaisie(evenement.target.value)}
              placeholder="Nom ou thème…"
              maxLength={100}
              className={clsx(CLASSES_SAISIE, 'pl-11')}
            />
          </div>
          <Bouton type="submit" variante="secondaire">
            Rechercher
          </Bouton>
        </form>
      </search>

      {isPending ? (
        <SqueletteListe avecVignette libelle="Chargement des cercles…" />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : communautes.length === 0 ? (
        <EtatVide
          icone={Compass}
          titre={recherche ? 'Aucun résultat' : 'Aucune communauté publique pour l’instant'}
        >
          {recherche
            ? `Aucune communauté publique ne correspond à « ${recherche} ».`
            : 'Soyez le premier à en créer une !'}
        </EtatVide>
      ) : (
        <>
          <div className={GRILLE}>
            {communautes.map((communaute) => (
              <CarteCommunaute key={communaute.id} communaute={communaute} />
            ))}
          </div>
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
        </>
      )}
    </div>
  )
}
