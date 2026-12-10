import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import { ArrowLeft, Barcode, PenLine, Search } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { CLASSES_LIBELLE, CLASSES_SAISIE } from '@/components/ui/Champ'
import { Chargement } from '@/components/ui/Chargement'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { useQueryClient } from '@tanstack/react-query'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { compterPagesPdf, deposerPdf, TAILLE_MAX_PDF_MO, verifierPdf } from '@/features/lecteur/api'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { normaliserErreur } from '@/lib/http'
import { ressembleAUnIsbn } from '@/lib/isbn'
import { useDiffere } from '@/lib/useDiffere'
import type { Livre } from '@/types/api'
import { rechercherIsbn, useAjouterLivre, useRechercheCatalogue } from '../api'
import type { DonneesAjout } from '../api'
import { ChampsFiche } from '../components/ChampsFiche'
import { ChampsSuivi } from '../components/ChampsSuivi'
import { Couverture } from '../components/Couverture'
import { nomsAuteurs } from '../libelles'
import {
  CHAMPS_FICHE,
  ficheDepuisProposition,
  ficheVide,
  schemaFiche,
  schemaSuivi,
  versDonneesFiche,
  versDonneesSuivi,
} from '../schemas'
import type { ValeursFiche, ValeursSuivi } from '../schemas'

type Etape =
  | { nom: 'recherche' }
  | { nom: 'selection'; livre: Livre }
  | { nom: 'saisie'; origine: 'manuelle' | 'open_library' | 'isbn_inconnu' }

/** Erreurs de l'API préfixées « livre. » rattachées aux champs du formulaire. */
const CORRESPONDANCE: Record<string, keyof ValeursFiche | `auteurs.${number}.nom`> = {
  ...Object.fromEntries(CHAMPS_FICHE.map((champ) => [`livre.${champ}`, champ])),
  ...Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [`livre.auteurs.${i}.nom`, `auteurs.${i}.nom` as const]),
  ),
}

/**
 * Ajout d'un livre. On cherche d'abord dans le catalogue partagé (pour ne
 * pas dupliquer une fiche existante) ; à défaut, on saisit la fiche, au
 * besoin pré-remplie par son ISBN.
 */
export function AjouterLivrePage() {
  const utilisateur = useUtilisateurConnecte()
  const navigate = useNavigate()
  const ajout = useAjouterLivre()
  const queryClient = useQueryClient()
  const [etape, setEtape] = useState<Etape>({ nom: 'recherche' })
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const [pdf, setPdf] = useState<File | null>(null)
  const [envoiPdf, setEnvoiPdf] = useState<number | null>(null)
  const [pagesPdf, setPagesPdf] = useState<number | null>(null)

  const formFiche = useForm<ValeursFiche>({
    resolver: zodResolver(schemaFiche),
    defaultValues: ficheVide,
  })
  const formSuivi = useForm<ValeursSuivi>({
    resolver: zodResolver(schemaSuivi),
    defaultValues: {
      statut: 'a_lire',
      format: 'papier',
      page_actuelle: '0',
      commence_le: '',
      termine_le: '',
      appreciation: '',
    },
  })

  /**
   * PDF choisi : son nombre de pages remplit le champ s'il est vide (on peut
   * le corriger), pour suivre la progression sans rien saisir.
   */
  const choisirPdf = (fichier: File | null) => {
    setPdf(fichier)
    setPagesPdf(null)
    if (!fichier) return
    void compterPagesPdf(fichier).then((pages) => {
      if (!pages) return
      setPagesPdf(pages)
      if (formFiche.getValues('nombre_pages').trim() === '') {
        formFiche.setValue('nombre_pages', String(pages), { shouldDirty: true })
        formFiche.clearErrors('nombre_pages')
      }
    })
  }

  const envoyer = async (donnees: DonneesAjout) => {
    setErreurGenerale(null)
    try {
      const entree = await ajout.mutateAsync(donnees)
      if (pdf) {
        // Le livre est ajouté : un échec du fichier n'annule pas l'ajout.
        setEnvoiPdf(0)
        const envoye = await deposerPdf(entree, pdf, setEnvoiPdf).then(
          () => true,
          () => false,
        )
        void queryClient.invalidateQueries({ queryKey: ['bibliotheque'] })
        navigate(`/bibliotheque/${entree.id}${envoye ? '' : '?onglet=suivi&fichier=echec'}`)
        return
      }
      navigate(`/bibliotheque/${entree.id}`)
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, formFiche.setError, CHAMPS_FICHE, CORRESPONDANCE),
      )
    }
  }

  const ajouterSelection = (livre: Livre) =>
    formSuivi.handleSubmit((suivi) => envoyer({ ...versDonneesSuivi(suivi), livre_id: livre.id }))()

  const ajouterSaisie = formFiche.handleSubmit((fiche) =>
    formSuivi.handleSubmit((suivi) =>
      envoyer({ ...versDonneesSuivi(suivi), livre: versDonneesFiche(fiche) }),
    )(),
  )

  const saisir = (valeurs: ValeursFiche, origine: Extract<Etape, { nom: 'saisie' }>['origine']) => {
    formFiche.reset(valeurs)
    setErreurGenerale(null)
    setEtape({ nom: 'saisie', origine })
  }

  const desactive = !utilisateur.email_verifie

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Link to="/bibliotheque" className="inline-flex items-center gap-1.5 self-start text-sm">
        <ArrowLeft aria-hidden="true" className="size-4" /> Ma bibliothèque
      </Link>
      <EnTetePage
        titre="Ajouter un livre"
        sousTitre="Cherchez-le d’abord : s’il est déjà connu de Lectorum, sa fiche est réutilisée."
      />

      {desactive && (
        <Alerte ton="erreur" titre="Adresse e-mail à confirmer">
          Confirmez d’abord votre adresse e-mail pour enrichir votre bibliothèque.
        </Alerte>
      )}

      {etape.nom === 'recherche' && (
        <Recherche
          onChoisir={(livre) => {
            setErreurGenerale(null)
            setEtape({ nom: 'selection', livre })
          }}
          onSaisir={saisir}
        />
      )}

      {etape.nom === 'selection' && (
        <Carte titre="Livre choisi">
          <div className="flex flex-col gap-5">
            {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
            <ResumeLivre livre={etape.livre} />
            <ChampsSuivi form={formSuivi} complet={false} />
            <ChampPdf fichier={pdf} onChange={choisirPdf} progression={envoiPdf} pages={pagesPdf} />
            <div className="flex flex-wrap justify-end gap-2.5">
              <Bouton variante="secondaire" onClick={() => setEtape({ nom: 'recherche' })}>
                Changer de livre
              </Bouton>
              <Bouton
                enCours={ajout.isPending || envoiPdf !== null}
                disabled={desactive}
                onClick={() => void ajouterSelection(etape.livre)}
              >
                Ajouter à ma bibliothèque
              </Bouton>
            </div>
          </div>
        </Carte>
      )}

      {etape.nom === 'saisie' && (
        <form onSubmit={ajouterSaisie} noValidate className="flex flex-col gap-6">
          {etape.origine === 'open_library' && (
            <Alerte titre="Fiche pré-remplie">
              Ces informations proviennent d’Open Library : vérifiez-les avant d’enregistrer.
            </Alerte>
          )}
          {etape.origine === 'isbn_inconnu' && (
            <Alerte titre="ISBN inconnu">
              Aucune information n’a été trouvée pour cet ISBN : complétez la fiche vous-même.
            </Alerte>
          )}
          {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

          <Carte titre="Fiche du livre">
            <ChampsFiche form={formFiche} />
          </Carte>
          <Carte titre="Ma lecture">
            <div className="flex flex-col gap-5">
              <ChampsSuivi form={formSuivi} complet={false} />
              <ChampPdf
                fichier={pdf}
                onChange={choisirPdf}
                progression={envoiPdf}
                pages={pagesPdf}
              />
            </div>
          </Carte>

          <div className="flex flex-wrap justify-end gap-2.5">
            <Bouton variante="secondaire" onClick={() => setEtape({ nom: 'recherche' })}>
              Retour à la recherche
            </Bouton>
            <Bouton
              type="submit"
              enCours={ajout.isPending || envoiPdf !== null}
              disabled={desactive}
            >
              Ajouter à ma bibliothèque
            </Bouton>
          </div>
        </form>
      )}
    </div>
  )
}

/** Fichier PDF facultatif, envoyé juste après l'ajout du livre. */
function ChampPdf({
  fichier,
  onChange,
  progression,
  pages,
}: {
  fichier: File | null
  onChange: (fichier: File | null) => void
  progression: number | null
  /** Nombre de pages lu dans le PDF choisi. */
  pages: number | null
}) {
  const id = useId()
  const champ = useRef<HTMLInputElement>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-2 border-t border-ligne pt-5">
      <label htmlFor={id} className={CLASSES_LIBELLE}>
        Fichier PDF du livre (facultatif)
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={champ}
          id={id}
          type="file"
          accept="application/pdf,.pdf"
          className="champ-fichier max-w-full text-[14px]"
          onChange={(evenement) => {
            const choisi = evenement.target.files?.[0] ?? null
            const probleme = choisi ? verifierPdf(choisi) : null
            setErreur(probleme)
            if (probleme && champ.current) champ.current.value = ''
            onChange(probleme ? null : choisi)
          }}
        />
        {fichier && progression === null && (
          <button
            type="button"
            className="text-[13px] text-encre-douce underline hover:text-accent"
            onClick={() => {
              onChange(null)
              if (champ.current) champ.current.value = ''
            }}
          >
            Ne pas joindre
          </button>
        )}
      </div>
      <p className="text-[13px] text-encre-douce">
        Pour le lire dans Lectorum. Privé, {TAILLE_MAX_PDF_MO} Mo au maximum ; sans couverture, sa
        première page sert de couverture.
      </p>
      {fichier && pages !== null && progression === null && (
        <p className="text-[13px] text-encre" aria-live="polite">
          {pages.toLocaleString('fr-FR')} pages dans ce PDF : elles serviront à suivre votre
          progression.
        </p>
      )}
      {progression !== null && (
        <p className="etiquette text-encre-douce" aria-live="polite">
          {progression < 100 ? `Envoi du PDF… ${progression} %` : 'Préparation de la couverture…'}
        </p>
      )}
      {erreur && (
        <p role="alert" className="text-[13px] text-danger">
          {erreur}
        </p>
      )}
    </div>
  )
}

function Recherche({
  onChoisir,
  onSaisir,
}: {
  onChoisir: (livre: Livre) => void
  onSaisir: (valeurs: ValeursFiche, origine: 'manuelle' | 'open_library' | 'isbn_inconnu') => void
}) {
  const [saisie, setSaisie] = useState('')
  const requete = useDiffere(saisie.trim())
  const resultats = useRechercheCatalogue(requete)
  const [isbnEnCours, setIsbnEnCours] = useState(false)
  const [erreurIsbn, setErreurIsbn] = useState<string | null>(null)
  const estIsbn = ressembleAUnIsbn(saisie)

  const chercherIsbn = async () => {
    setIsbnEnCours(true)
    setErreurIsbn(null)
    try {
      const resultat = await rechercherIsbn(saisie.trim())
      if (resultat.source === 'catalogue') onChoisir(resultat.livre)
      else onSaisir(ficheDepuisProposition(resultat.proposition), 'open_library')
    } catch (erreur) {
      const erreurApi = normaliserErreur(erreur)
      if (erreurApi.estIntrouvable) onSaisir({ ...ficheVide, isbn: saisie.trim() }, 'isbn_inconnu')
      else setErreurIsbn(erreurApi.message)
    } finally {
      setIsbnEnCours(false)
    }
  }

  return (
    <Carte>
      <div className="flex flex-col gap-5">
        <search className="flex flex-col gap-2">
          <label htmlFor="recherche-catalogue" className={CLASSES_LIBELLE}>
            Titre, auteur ou ISBN
          </label>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-[1_1_260px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-encre-douce"
              />
              <input
                id="recherche-catalogue"
                type="search"
                value={saisie}
                onChange={(evenement) => setSaisie(evenement.target.value)}
                onKeyDown={(evenement) => {
                  if (evenement.key === 'Enter' && estIsbn) {
                    evenement.preventDefault()
                    void chercherIsbn()
                  }
                }}
                placeholder="Ex. : Une si longue lettre, Mariama Bâ, 978…"
                maxLength={100}
                autoComplete="off"
                className={clsx(CLASSES_SAISIE, 'pl-11')}
              />
            </div>
            {estIsbn && (
              <Bouton
                variante="secondaire"
                enCours={isbnEnCours}
                icone={<Barcode aria-hidden="true" className="size-4.5" />}
                onClick={() => void chercherIsbn()}
              >
                Rechercher cet ISBN
              </Bouton>
            )}
          </div>
          {erreurIsbn && <p className="text-[13px] text-danger">{erreurIsbn}</p>}
        </search>

        {requete.length >= 2 && (
          <section aria-label="Résultats du catalogue" aria-live="polite">
            {resultats.isFetching && !resultats.data ? (
              <div className="flex justify-center py-6 text-accent">
                <Chargement libelle="Recherche…" />
              </div>
            ) : resultats.isError ? (
              <Alerte ton="erreur">{resultats.error.message}</Alerte>
            ) : resultats.data?.length ? (
              <ul className="flex flex-col divide-y divide-ligne">
                {resultats.data.map((livre) => (
                  <li key={livre.id} className="flex flex-wrap items-center gap-4 py-3.5">
                    <ResumeLivre livre={livre} />
                    {livre.mon_entree_id ? (
                      <BoutonLien to={`/bibliotheque/${livre.mon_entree_id}`} variante="fantome">
                        Déjà dans ma bibliothèque
                      </BoutonLien>
                    ) : (
                      <Bouton
                        variante="secondaire"
                        onClick={() => onChoisir(livre)}
                        aria-label={`Choisir « ${livre.titre} »`}
                      >
                        Choisir
                      </Bouton>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-encre-douce">
                Aucun livre du catalogue ne correspond à « {requete} ».
              </p>
            )}
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ligne pt-5">
          <p className="text-encre-douce">Le livre n’y est pas ?</p>
          <Bouton
            icone={<PenLine aria-hidden="true" className="size-4.5" />}
            onClick={() =>
              onSaisir(
                estIsbn
                  ? { ...ficheVide, isbn: saisie.trim() }
                  : { ...ficheVide, titre: saisie.trim() },
                'manuelle',
              )
            }
          >
            Saisir la fiche
          </Bouton>
        </div>
      </div>
    </Carte>
  )
}

/** Couverture et informations essentielles d'une fiche du catalogue. */
function ResumeLivre({ livre }: { livre: Livre }) {
  const details = [
    livre.editeur,
    livre.annee_publication,
    livre.nombre_pages && `${livre.nombre_pages} p.`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex min-w-0 flex-1 items-center gap-4">
      <Couverture livre={livre} largeur={56} />
      <div className="min-w-0">
        <p className="font-semibold">{livre.titre}</p>
        <p className="text-[13px] text-encre-douce">{nomsAuteurs(livre.auteurs)}</p>
        {details && <p className="text-[13px] text-encre-douce">{details}</p>}
      </div>
    </div>
  )
}
