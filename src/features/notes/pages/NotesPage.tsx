import { NotebookText, Plus, Quote, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { SqueletteListe } from '@/components/ui/Squelette'
import { Aide } from '@/components/ui/Aide'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { ChampRecherche, Filtre, Pagination } from '@/components/ui/Filtres'
import { Onglets } from '@/components/ui/Onglets'
import { useDiffere } from '@/lib/useDiffere'
import type { TypeNote, VisibiliteNote } from '@/types/api'
import { useCategoriesNotes, useCitations, useNotes } from '../api'
import type { FiltresNotes } from '../api'
import { GestionCategories } from '../components/GestionCategories'
import { LigneCitation, LigneNote } from '../components/LigneNote'
import { TYPES_NOTE, VISIBILITES } from '../libelles'

/** Mes notes et citations, tous livres confondus ; filtres dans l'URL. */
export function NotesPage() {
  const [parametres, setParametres] = useSearchParams()
  const citations = parametres.get('onglet') === 'citations'
  const [saisie, setSaisie] = useState(parametres.get('q') ?? '')
  const q = useDiffere(saisie.trim(), 350)
  const filtres: FiltresNotes = {
    q,
    type: (parametres.get('type') ?? '') as TypeNote | '',
    categorie: parametres.get('categorie') ?? '',
    visibilite: (parametres.get('visibilite') ?? '') as VisibiliteNote | '',
    page: Number(parametres.get('page')) || 1,
  }
  const filtresCitations: FiltresNotes = {
    q,
    visibilite: filtres.visibilite,
    page: filtres.page,
  }
  const notes = useNotes(citations ? { per_page: 1 } : filtres)
  const releves = useCitations(citations ? filtresCitations : { per_page: 1 })
  const categories = useCategoriesNotes()
  const [gestion, setGestion] = useState(false)

  const changer = (cle: string, valeur: string) =>
    setParametres(
      (actuels) => {
        const suivants = new URLSearchParams(actuels)
        if (valeur) suivants.set(cle, valeur)
        else suivants.delete(cle)
        if (cle !== 'page') suivants.delete('page')
        return suivants
      },
      { replace: true },
    )
  const lienOnglet = (onglet: string) => (onglet ? `/notes?onglet=${onglet}` : '/notes')
  const filtre = Boolean(q || filtres.type || filtres.categorie || filtres.visibilite)
  const requete = citations ? releves : notes
  const total = (notes.data?.meta.total ?? 0) + (releves.data?.meta.total ?? 0)

  return (
    <>
      <EnTetePage
        surtitre={
          notes.data && releves.data && !filtre ? `${total} notes et citations` : 'Mes lectures'
        }
        titre="Notes"
        aide={
          <Aide libelle="À quoi servent les notes ?" titre="Note ou carnet ?">
            <p>
              Une <strong>note</strong> garde <strong>ce que vous retenez</strong> d’un livre : idée
              principale, passage important, réflexion, question ou critique. Elle est rattachée à
              un livre et, si vous voulez, à une page.
            </p>
            <p>
              Une <strong>citation</strong> recopie un extrait tel quel, avec sa page et son auteur.
            </p>
            <p>
              Vous les retrouvez sur la fiche du livre et sur le tableau de bord, et pouvez les
              partager dans le fil d’une communauté.
            </p>
            <p className="text-encre-douce">
              Le temps passé à lire et les pages lues s’enregistrent plutôt en séance, dans un{' '}
              <Link to="/carnets">carnet</Link>.
            </p>
          </Aide>
        }
        actions={
          <>
            <BoutonLien
              to="/notes/nouvelle"
              icone={<Plus aria-hidden="true" className="size-4.5" />}
            >
              Nouvelle note
            </BoutonLien>
            <BoutonLien to="/notes/nouvelle?nature=citation" variante="secondaire">
              Nouvelle citation
            </BoutonLien>
          </>
        }
      />

      <Onglets
        libelle="Notes ou citations"
        onglets={[
          {
            cle: 'notes',
            libelle: 'Notes',
            compte: citations || !filtre ? notes.data?.meta.total : undefined,
            lien: lienOnglet(''),
            actif: !citations,
          },
          {
            cle: 'citations',
            libelle: 'Citations',
            compte: !citations || !filtre ? releves.data?.meta.total : undefined,
            lien: lienOnglet('citations'),
            actif: citations,
          },
        ]}
      />

      <div className="-mt-4 grid grid-cols-2 gap-x-3 gap-y-3.5 sm:gap-x-7 sm:gap-y-2 xl:grid-cols-[2fr_1fr_1fr_1fr] max-sm:[&>*:first-child]:col-span-2 max-sm:[&>*:last-child:nth-child(even)]:col-span-2">
        <ChampRecherche
          libelle={citations ? 'Rechercher dans mes citations' : 'Rechercher dans mes notes'}
          valeur={saisie}
          onSaisie={setSaisie}
          placeholder={citations ? 'Texte, auteur, livre…' : 'Mot, idée, livre…'}
        />
        {!citations && (
          <Filtre
            libelle="Catégorie"
            valeur={filtres.type ?? ''}
            onChange={(v) => changer('type', v)}
          >
            <option value="">Toutes</option>
            {TYPES_NOTE.map((type) => (
              <option key={type.code} value={type.code}>
                {type.libelle}
              </option>
            ))}
          </Filtre>
        )}
        {!citations && (
          <Filtre
            libelle="Classement"
            valeur={filtres.categorie ?? ''}
            onChange={(v) => (v === 'gerer' ? setGestion(true) : changer('categorie', v))}
          >
            <option value="">Tous</option>
            <option value="aucune">Non classées</option>
            {categories.data?.map((categorie) => (
              <option key={categorie.id} value={categorie.id}>
                {categorie.nom} ({categorie.nombre_notes})
              </option>
            ))}
            <option value="gerer">Gérer les classements…</option>
          </Filtre>
        )}
        <Filtre
          libelle="Portée"
          valeur={filtres.visibilite ?? ''}
          onChange={(v) => changer('visibilite', v)}
        >
          <option value="">Toutes</option>
          {VISIBILITES.map((visibilite) => (
            <option key={visibilite.code} value={visibilite.code}>
              {visibilite.libelle}
            </option>
          ))}
        </Filtre>
      </div>

      {requete.isPending ? (
        <SqueletteListe libelle="Chargement des notes…" />
      ) : requete.isError ? (
        <ErreurChargement
          message={requete.error.message}
          onReessayer={() => void requete.refetch()}
        />
      ) : requete.data.data.length === 0 ? (
        filtre ? (
          <EtatVide icone={SearchX} titre="Rien ne correspond">
            Modifiez la recherche ou les filtres.
          </EtatVide>
        ) : citations ? (
          <EtatVide
            icone={Quote}
            titre="Aucune citation relevée"
            actions={
              <BoutonLien to="/notes/nouvelle?nature=citation">Relever une citation</BoutonLien>
            }
          >
            Gardez les phrases qui vous ont marqué : courtes, attribuées, avec leur page.
          </EtatVide>
        ) : (
          <EtatVide
            icone={NotebookText}
            titre="Aucune note pour l’instant"
            actions={<BoutonLien to="/notes/nouvelle">Écrire une note</BoutonLien>}
          >
            Idées principales, réflexions, questions : vos notes sont privées tant que vous ne les
            partagez pas.
          </EtatVide>
        )
      ) : (
        <div aria-busy={requete.isPlaceholderData || undefined} className="flex flex-col gap-6">
          <ul aria-busy={requete.isPlaceholderData || undefined} className="cascade actualisation">
            {citations
              ? releves.data?.data.map((citation) => (
                  <li key={citation.id}>
                    <LigneCitation citation={citation} avecLivre />
                  </li>
                ))
              : notes.data?.data.map((note) => (
                  <li key={note.id}>
                    <LigneNote note={note} avecLivre />
                  </li>
                ))}
          </ul>
          <Pagination
            page={requete.data.meta.current_page}
            derniere={requete.data.meta.last_page}
            onPage={(page) => changer('page', String(page))}
          />
        </div>
      )}

      {!citations && (
        <Bouton variante="fantome" className="self-start" onClick={() => setGestion(true)}>
          Gérer mes classements
        </Bouton>
      )}
      <GestionCategories ouverte={gestion} onFermer={() => setGestion(false)} />
    </>
  )
}
