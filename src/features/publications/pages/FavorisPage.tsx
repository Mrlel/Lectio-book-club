import { Bookmark } from 'lucide-react'
import { Bouton } from '@/components/ui/Bouton'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { SqueletteListe } from '@/components/ui/Squelette'
import { useMesFavoris } from '../api'
import { CartePublication } from '../components/CartePublication'

/**
 * Publications mises de côté, de tous les espaces. Le serveur ne renvoie que
 * celles encore accessibles (communauté quittée, publication masquée : retirées).
 */
export function FavorisPage() {
  const favoris = useMesFavoris()
  const publications = favoris.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <>
      <EnTetePage titre="Mes favoris" sousTitre="Les publications que vous avez mises de côté." />
      <div className="max-w-3xl">
        {favoris.isPending ? (
          <SqueletteListe avecVignette libelle="Chargement des favoris…" />
        ) : favoris.isError ? (
          <ErreurChargement
            message={favoris.error.message}
            onReessayer={() => void favoris.refetch()}
          />
        ) : publications.length === 0 ? (
          <EtatVide icone={Bookmark} titre="Aucun favori">
            Ajoutez une publication à vos favoris pour la retrouver ici.
          </EtatVide>
        ) : (
          <div className="cascade">
            {publications.map((publication) => (
              <CartePublication
                key={publication.id}
                publication={publication}
                espace={publication.communaute?.slug ?? null}
              />
            ))}
          </div>
        )}
        {favoris.hasNextPage && (
          <Bouton
            variante="secondaire"
            className="mt-4"
            onClick={() => void favoris.fetchNextPage()}
            enCours={favoris.isFetchingNextPage}
          >
            Afficher plus
          </Bouton>
        )}
      </div>
    </>
  )
}
