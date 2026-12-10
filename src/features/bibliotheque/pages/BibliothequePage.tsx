import { BookOpen, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { ChampRecherche, Filtre, OngletsFiltre, Pagination } from '@/components/ui/Filtres'
import { SqueletteGrilleLivres } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { pluriel } from '@/lib/format'
import type { StatutLecture, TriBibliotheque } from '@/types/api'
import { useBibliotheque, useFiltresDisponibles } from '../api'
import type { FiltresBibliotheque } from '../api'
import { CarteLivre } from '../components/CarteLivre'
import { STATUTS, TRIS } from '../libelles'

const CLES_FILTRES = ['q', 'statut', 'auteur', 'genre', 'tri', 'page'] as const

/** Ma bibliothèque : les filtres vivent dans l'URL (partageables, bouton Retour). */
export function BibliothequePage() {
  const [parametres, setParametres] = useSearchParams()
  const filtres: FiltresBibliotheque = {
    q: parametres.get('q') ?? '',
    statut: (parametres.get('statut') ?? '') as StatutLecture | '',
    auteur: parametres.get('auteur') ?? '',
    genre: parametres.get('genre') ?? '',
    tri: (parametres.get('tri') ?? 'ajout') as TriBibliotheque,
    page: Number(parametres.get('page')) || 1,
  }
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useBibliotheque(filtres)
  const disponibles = useFiltresDisponibles()
  const [saisie, setSaisie] = useState(filtres.q ?? '')

  /** Change un filtre et revient à la première page. */
  const changer = (cle: (typeof CLES_FILTRES)[number], valeur: string) => {
    setParametres((actuels) => {
      const suivants = new URLSearchParams(actuels)
      if (valeur && !(cle === 'tri' && valeur === 'ajout')) suivants.set(cle, valeur)
      else suivants.delete(cle)
      if (cle !== 'page') suivants.delete('page')
      return suivants
    })
  }

  const total = data?.compteurs.tous ?? 0
  const filtre = Boolean(filtres.q || filtres.auteur || filtres.genre || filtres.statut)
  const bibliothequeVide = !filtre && total === 0

  return (
    <>
      <EnTetePage
        surtitre={data && total > 0 ? pluriel(total, 'ouvrage') : 'Mes livres'}
        titre="Bibliothèque"
        sousTitre={
          data && total === 0 && !filtre
            ? 'Rassemblez ici tous vos livres, lus ou à lire.'
            : undefined
        }
        actions={
          <BoutonLien
            to="/bibliotheque/ajouter"
            icone={<Plus aria-hidden="true" className="size-4.5" />}
          >
            Ajouter un livre
          </BoutonLien>
        }
      />

      {!bibliothequeVide && (
        <>
          <OngletsFiltre
            legende="Filtrer par statut"
            valeur={(filtres.statut ?? '') as StatutLecture | ''}
            onChange={(code) => changer('statut', code)}
            options={[{ code: '' as const, pluriel: 'Tous' }, ...STATUTS].map((statut) => ({
              code: statut.code,
              libelle: statut.pluriel,
              compte: data?.compteurs[statut.code || 'tous'],
            }))}
          />
          <div className="-mt-4 grid grid-cols-2 gap-x-3 gap-y-3.5 sm:gap-x-7 sm:gap-y-2 xl:grid-cols-[2fr_1fr_1fr_1fr] max-sm:[&>*:first-child]:col-span-2 max-sm:[&>*:last-child:nth-child(even)]:col-span-2">
            <ChampRecherche
              libelle="Rechercher dans ma bibliothèque"
              valeur={saisie}
              onSaisie={(valeur) => {
                setSaisie(valeur)
                if (valeur === '') changer('q', '')
              }}
              onRechercher={() => changer('q', saisie.trim())}
              placeholder="Titre, auteur ou ISBN"
            />
            <Filtre
              libelle="Auteur"
              valeur={filtres.auteur ?? ''}
              onChange={(v) => changer('auteur', v)}
            >
              <option value="">Tous</option>
              {disponibles.data?.auteurs.map((auteur) => (
                <option key={auteur.id} value={auteur.id}>
                  {auteur.nom_complet}
                </option>
              ))}
            </Filtre>
            <Filtre
              libelle="Genre"
              valeur={filtres.genre ?? ''}
              onChange={(v) => changer('genre', v)}
            >
              <option value="">Tous</option>
              {disponibles.data?.genres.map((genre) => (
                <option key={genre.id} value={genre.id.toString()}>
                  {genre.nom}
                </option>
              ))}
            </Filtre>
            <Filtre
              libelle="Tri"
              valeur={filtres.tri ?? 'ajout'}
              onChange={(v) => changer('tri', v)}
            >
              {TRIS.map((tri) => (
                <option key={tri.code} value={tri.code}>
                  {tri.libelle}
                </option>
              ))}
            </Filtre>
          </div>
        </>
      )}

      {isPending ? (
        <SqueletteGrilleLivres />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : bibliothequeVide ? (
        <EtatVide
          icone={BookOpen}
          titre="Votre bibliothèque est vide"
          actions={<BoutonLien to="/bibliotheque/ajouter">Ajouter mon premier livre</BoutonLien>}
        >
          Ajoutez les livres que vous lisez, avez lus ou voulez lire : vous suivrez ensuite votre
          progression.
        </EtatVide>
      ) : data.data.length === 0 ? (
        <EtatVide icone={SearchX} titre="Aucun livre ne correspond">
          Modifiez la recherche ou les filtres.
        </EtatVide>
      ) : (
        <>
          <ul
            aria-busy={isPlaceholderData || undefined}
            className="cascade actualisation grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-7 gap-y-11 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]"
          >
            {data.data.map((entree) => (
              <li key={entree.id}>
                <CarteLivre entree={entree} />
              </li>
            ))}
          </ul>
          <Pagination
            page={data.meta.current_page}
            derniere={data.meta.last_page}
            onPage={(page) => changer('page', String(page))}
          />
        </>
      )}
    </>
  )
}
