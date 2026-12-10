import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, BookCheck, BookOpen, BookX, FileUp, PenLine, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Badge } from '@/components/ui/Badge'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SqueletteFiche, SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { Onglets } from '@/components/ui/Onglets'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useCitations, useCreerCitation, useCreerNote, useNotes } from '@/features/notes/api'
import { FormulaireCitation } from '@/features/notes/components/FormulaireCitation'
import { FormulaireNote } from '@/features/notes/components/FormulaireNote'
import { LigneCitation, LigneNote } from '@/features/notes/components/LigneNote'
import { GestionFichier } from '@/features/lecteur/components/GestionFichier'
import { useSeancesLivre } from '@/features/seances/api'
import { ListeSeances } from '@/features/seances/components/ListeSeances'
import { dateLongue, pluriel } from '@/lib/format'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { ErreurApi } from '@/lib/http'
import type { EntreeBibliotheque } from '@/types/api'
import { useEntree, useModifierSuivi, useRetirerLivre } from '../api'
import { BarreProgression } from '../components/BarreProgression'
import { ChampsSuivi } from '../components/ChampsSuivi'
import { Couverture } from '../components/Couverture'
import { libelleFormat, libelleLangue, libelleStatut, ROLES_AUTEUR, tonStatut } from '../libelles'
import { schemaSuivi, suiviDepuisEntree, versDonneesSuivi } from '../schemas'
import type { ValeursSuivi } from '../schemas'
import { toast } from '@/lib/toast'

/** Fiche détaillée d'un livre de ma bibliothèque. */
export function FicheLivrePage() {
  const { id = '' } = useParams()
  const { data: entree, isPending, isError, error, refetch } = useEntree(id)

  if (isPending) return <SqueletteFiche />

  if (isError) {
    if (error instanceof ErreurApi && error.estIntrouvable) {
      return (
        <EtatVide
          icone={BookX}
          titre="Livre introuvable"
          actions={<BoutonLien to="/bibliotheque">Ma bibliothèque</BoutonLien>}
        >
          Il ne figure pas (ou plus) dans votre bibliothèque.
        </EtatVide>
      )
    }

    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
  }

  return <Fiche entree={entree} />
}

type OngletFiche = 'notes' | 'citations' | 'seances' | 'suivi'

function Fiche({ entree }: { entree: EntreeBibliotheque }) {
  const { livre } = entree
  const [parametres] = useSearchParams()
  const demande = parametres.get('onglet')
  const onglet: OngletFiche =
    demande === 'citations' || demande === 'seances' || demande === 'suivi' ? demande : 'notes'
  const auteurs = livre.auteurs.filter((auteur) => auteur.role === 'auteur')
  const autres = livre.auteurs.filter((auteur) => auteur.role !== 'auteur')
  const lien = (cle: OngletFiche) =>
    cle === 'notes' ? `/bibliotheque/${entree.id}` : `/bibliotheque/${entree.id}?onglet=${cle}`

  return (
    <div className="apparition flex flex-col gap-9">
      <Link to="/bibliotheque" className="inline-flex items-center gap-1.5 self-start etiquette">
        <ArrowLeft aria-hidden="true" className="size-3.5" /> Bibliothèque
      </Link>

      <div className="flex flex-wrap items-end gap-x-14 gap-y-8">
        {livre.couverture_url && <Couverture livre={livre} largeur={150} />}
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
          <Badge ton={tonStatut(entree.statut)}>{libelleStatut(entree.statut)}</Badge>
          <div>
            <h1 className="titre-display text-[44px] sm:text-[72px]">{livre.titre}</h1>
            {livre.sous_titre && (
              <p className="mt-2 text-xl text-encre-douce">{livre.sous_titre}</p>
            )}
          </div>
          <p className="text-xl">
            {(auteurs.length ? auteurs : livre.auteurs).map((a) => a.nom_complet).join(', ')}
            {autres.length > 0 && auteurs.length > 0 && (
              <span className="text-[15px] text-encre-douce">
                {' · '}
                {autres
                  .map(
                    (a) =>
                      `${ROLES_AUTEUR.find((r) => r.code === a.role)?.libelle ?? a.role} : ${a.nom_complet}`,
                  )
                  .join(' · ')}
              </span>
            )}
          </p>
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            {livre.genres.length > 0 && (
              <Info terme={livre.genres.length > 1 ? 'Genres' : 'Genre'}>
                {livre.genres.map((genre) => genre.nom).join(', ')}
              </Info>
            )}
            {livre.langue && <Info terme="Langue">{libelleLangue(livre.langue)}</Info>}
            <Info terme="Format">{libelleFormat(entree.format)}</Info>
            {livre.nombre_pages && (
              <Info terme="Pages">{livre.nombre_pages.toLocaleString('fr-FR')}</Info>
            )}
            {entree.nombre_seances !== undefined && (
              <Info terme="Séances">{entree.nombre_seances}</Info>
            )}
          </dl>
          {entree.progression !== null && entree.statut !== 'a_lire' && (
            <BarreProgression valeur={entree.progression} />
          )}
        </div>
      </div>

      <Actions entree={entree} />

      <Onglets
        libelle="Contenu du livre"
        onglets={[
          {
            cle: 'notes',
            libelle: 'Notes',
            compte: entree.nombre_notes,
            lien: lien('notes'),
            actif: onglet === 'notes',
          },
          {
            cle: 'citations',
            libelle: 'Citations',
            compte: entree.nombre_citations,
            lien: lien('citations'),
            actif: onglet === 'citations',
          },
          {
            cle: 'seances',
            libelle: 'Séances',
            compte: entree.nombre_seances,
            lien: lien('seances'),
            actif: onglet === 'seances',
          },
          {
            cle: 'suivi',
            libelle: 'Suivi et fiche',
            lien: lien('suivi'),
            actif: onglet === 'suivi',
          },
        ]}
      />

      {onglet === 'notes' || onglet === 'citations' ? (
        <NotesDuLivre entree={entree} citations={onglet === 'citations'} />
      ) : onglet === 'seances' ? (
        <SeancesDuLivre entree={entree} />
      ) : (
        <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <MonSuivi entree={entree} />
          <div className="flex flex-col gap-14">
            <GestionFichier entree={entree} />
            <APropos entree={entree} />
          </div>
        </div>
      )}
    </div>
  )
}

function APropos({ entree }: { entree: EntreeBibliotheque }) {
  const { livre } = entree

  return (
    <Carte titre="À propos du livre">
      {livre.description && (
        <p className="mb-4 font-lecture text-lg leading-relaxed whitespace-pre-line">
          {livre.description}
        </p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
        {livre.categorie && <InfoLigne terme="Catégorie">{livre.categorie.nom}</InfoLigne>}
        {livre.editeur && <InfoLigne terme="Éditeur">{livre.editeur}</InfoLigne>}
        {livre.annee_publication && (
          <InfoLigne terme="Publication">{livre.annee_publication}</InfoLigne>
        )}
        {livre.isbn_13 && <InfoLigne terme="ISBN-13">{livre.isbn_13}</InfoLigne>}
        {livre.isbn_10 && <InfoLigne terme="ISBN-10">{livre.isbn_10}</InfoLigne>}
        <InfoLigne terme="Ajouté le">{dateLongue(entree.ajoute_le)}</InfoLigne>
      </dl>
      {!livre.description && !livre.editeur && !livre.isbn_13 && entree.peut_modifier_fiche && (
        <p className="mt-4 text-[13px] text-encre-douce">
          Complétez la fiche (éditeur, ISBN, description) avec « Modifier la fiche ».
        </p>
      )}
    </Carte>
  )
}

/** Notes ou citations du livre, avec le formulaire court à côté (maquette). */
function NotesDuLivre({ entree, citations }: { entree: EntreeBibliotheque; citations: boolean }) {
  const utilisateur = useUtilisateurConnecte()
  const filtres = { livre: entree.livre.id, per_page: 50 }
  const notes = useNotes(filtres)
  const releves = useCitations(filtres)
  const creationNote = useCreerNote()
  const creationCitation = useCreerCitation()
  const requete = citations ? releves : notes

  return (
    <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label={citations ? 'Citations du livre' : 'Notes du livre'}>
        {requete.isPending ? (
          <SqueletteListe nombre={3} libelle="Chargement des notes…" />
        ) : requete.isError ? (
          <ErreurChargement
            message={requete.error.message}
            onReessayer={() => void requete.refetch()}
          />
        ) : requete.data.data.length === 0 ? (
          <p className="border-t border-ligne pt-6 font-lecture text-lg text-encre-douce">
            {citations
              ? 'Aucune citation relevée dans ce livre.'
              : 'Aucune note sur ce livre. Notez une idée pendant que la page est encore ouverte.'}
          </p>
        ) : (
          <ul className="cascade">
            {citations
              ? releves.data?.data.map((citation) => (
                  <li key={citation.id}>
                    <LigneCitation citation={citation} />
                  </li>
                ))
              : notes.data?.data.map((note) => (
                  <li key={note.id}>
                    <LigneNote note={note} />
                  </li>
                ))}
          </ul>
        )}
      </section>
      {utilisateur.email_verifie && (
        <aside className="border-t border-encre pt-2.5 lg:sticky lg:top-8">
          <h2 className="mb-6 etiquette">{citations ? 'Nouvelle citation' : 'Nouvelle note'}</h2>
          {citations ? (
            <FormulaireCitation
              livreId={entree.livre.id}
              compact
              enCours={creationCitation.isPending}
              libelleEnvoi="Enregistrer la citation"
              onEnvoyer={(donnees) =>
                creationCitation.mutateAsync({ ...donnees, livre_id: entree.livre.id })
              }
            />
          ) : (
            <FormulaireNote
              livreId={entree.livre.id}
              compact
              enCours={creationNote.isPending}
              libelleEnvoi="Enregistrer la note"
              onEnvoyer={(donnees) =>
                creationNote.mutateAsync({ ...donnees, livre_id: entree.livre.id })
              }
            />
          )}
        </aside>
      )}
    </div>
  )
}

function SeancesDuLivre({ entree }: { entree: EntreeBibliotheque }) {
  const seances = useSeancesLivre(entree.id)

  return (
    <ListeSeances
      requete={seances}
      contexte="livre"
      modifiable
      vide={
        <p className="border-t border-ligne pt-6 text-encre-douce">
          Aucune séance pour ce livre. Une séance fait avancer votre page actuelle automatiquement.
        </p>
      }
    />
  )
}

function Actions({ entree }: { entree: EntreeBibliotheque }) {
  const navigate = useNavigate()
  const retrait = useRetirerLivre(entree.id)
  const fin = useModifierSuivi(entree.id)
  const utilisateur = useUtilisateurConnecte()
  const [confirmation, setConfirmation] = useState(false)

  return (
    <div className="flex flex-wrap gap-2.5 max-sm:flex-col max-sm:[&>*]:w-full">
      {entree.fichier ? (
        <BoutonLien
          to={`/bibliotheque/${entree.id}/lire`}
          icone={<BookOpen aria-hidden="true" className="size-4.5" />}
        >
          {entree.fichier.page && entree.fichier.page > 1
            ? `Reprendre la lecture · p. ${entree.fichier.page}`
            : 'Lire le livre'}
        </BoutonLien>
      ) : (
        <BoutonLien
          to={`/bibliotheque/${entree.id}?onglet=suivi`}
          variante="secondaire"
          icone={<FileUp aria-hidden="true" className="size-4.5" />}
        >
          Ajouter le PDF
        </BoutonLien>
      )}
      {utilisateur.email_verifie && (
        <BoutonLien
          to={`/seances/nouvelle?livre=${entree.id}`}
          icone={<Plus aria-hidden="true" className="size-4.5" />}
        >
          Nouvelle séance
        </BoutonLien>
      )}
      {(entree.statut === 'en_cours' || entree.statut === 'en_pause') && (
        // Terminé aujourd'hui, à la dernière page : il compte alors dans « livres lus ».
        <Bouton
          variante="secondaire"
          icone={<BookCheck aria-hidden="true" className="size-4.5" />}
          disabled={!utilisateur.email_verifie}
          enCours={fin.isPending}
          onClick={() =>
            fin.mutate(
              { statut: 'termine' },
              { onSuccess: () => toast.succes('Livre terminé : il compte parmi vos livres lus.') },
            )
          }
        >
          J’ai terminé ce livre
        </Bouton>
      )}
      {fin.isError && (
        <Alerte ton="erreur" className="basis-full">
          {fin.error.message}
        </Alerte>
      )}
      {entree.peut_modifier_fiche && (
        <BoutonLien
          to={`/bibliotheque/${entree.id}/modifier`}
          variante="secondaire"
          icone={<PenLine aria-hidden="true" className="size-4.5" />}
        >
          Modifier la fiche
        </BoutonLien>
      )}
      <Bouton
        variante="fantome"
        icone={<Trash2 aria-hidden="true" className="size-4.5" />}
        disabled={!utilisateur.email_verifie}
        onClick={() => setConfirmation(true)}
      >
        Retirer de ma bibliothèque
      </Bouton>

      <Modale
        ouverte={confirmation}
        onFermer={() => setConfirmation(false)}
        titre="Retirer ce livre ?"
        description={`« ${entree.livre.titre} » et votre suivi de lecture seront retirés de votre bibliothèque${
          entree.nombre_seances
            ? `, ainsi que ${entree.nombre_seances > 1 ? 'ses' : 'sa'} ${pluriel(entree.nombre_seances, 'séance')} de lecture`
            : ''
        }.`}
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setConfirmation(false)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={retrait.isPending}
              onClick={() =>
                retrait.mutate(undefined, { onSuccess: () => navigate('/bibliotheque') })
              }
            >
              Retirer
            </Bouton>
          </>
        }
      >
        {retrait.isError && <Alerte ton="erreur">{retrait.error.message}</Alerte>}
      </Modale>
    </div>
  )
}

function MonSuivi({ entree }: { entree: EntreeBibliotheque }) {
  const modification = useModifierSuivi(entree.id)
  const utilisateur = useUtilisateurConnecte()
  const [message, setMessage] = useState<{ ton: 'succes' | 'erreur'; texte: string } | null>(null)
  const form = useForm<ValeursSuivi>({
    resolver: zodResolver(schemaSuivi),
    defaultValues: suiviDepuisEntree(entree),
  })

  // Les valeurs déduites par le serveur (dates, dernière page) remplacent la saisie.
  useEffect(() => form.reset(suiviDepuisEntree(entree)), [entree, form])

  const enregistrer = form.handleSubmit(async (valeurs) => {
    setMessage(null)
    try {
      await modification.mutateAsync(versDonneesSuivi(valeurs))
      toast.succes('Suivi enregistré.')
    } catch (erreur) {
      const general = appliquerErreursServeur(erreur, form.setError, [
        'statut',
        'format',
        'page_actuelle',
        'commence_le',
        'termine_le',
        'appreciation',
      ])
      if (general) setMessage({ ton: 'erreur', texte: general })
    }
  })

  return (
    <Carte titre="Mon suivi">
      <form onSubmit={enregistrer} noValidate className="flex flex-col gap-5">
        {message && <Alerte ton={message.ton}>{message.texte}</Alerte>}
        <ChampsSuivi form={form} nombrePages={entree.livre.nombre_pages} />
        <div className="flex justify-end">
          <Bouton
            type="submit"
            enCours={modification.isPending}
            disabled={!utilisateur.email_verifie || !form.formState.isDirty}
          >
            Enregistrer
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}

function Info({ terme, children }: { terme: string; children: ReactNode }) {
  return (
    <div>
      <dt className="etiquette text-encre-douce">{terme}</dt>
      <dd className="mt-1 text-[17px] font-medium">{children}</dd>
    </div>
  )
}

function InfoLigne({ terme, children }: { terme: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-encre-douce">{terme}</dt>
      <dd>{children}</dd>
    </>
  )
}
