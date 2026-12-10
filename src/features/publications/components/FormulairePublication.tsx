import { clsx } from 'clsx'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Bouton } from '@/components/ui/Bouton'
import { ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useCitations, useNotes } from '@/features/notes/api'
import { useChoixLivres } from '@/features/seances/api'
import { ErreurApi } from '@/lib/http'
import type { ContenuPartageable, TypePublication } from '@/types/api'
import type { Espace } from '../api'
import { useCreerPublication } from '../api'
import { LIVRE_OBLIGATOIRE, LIVRE_POSSIBLE, TYPES_PUBLICATION } from '../libelles'
import { Etoiles } from './Etoiles'

const PLACEHOLDERS: Record<TypePublication, string> = {
  discussion: 'Lancez la conversation…',
  avis: 'Ce que vous en avez pensé…',
  progression: 'Où en êtes-vous, qu’en pensez-vous pour l’instant ?',
  recommandation: 'Pourquoi le recommandez-vous ?',
  decouverte: 'Racontez votre trouvaille…',
  note: 'Pourquoi partager cette note ?',
  citation: 'Ce que ce passage vous inspire…',
}

/**
 * Nouvelle publication dans l'espace (communauté ou espace public) : une ligne
 * discrète (maquette) qui déplie le formulaire complet.
 */
export function FormulairePublication({ espace }: { espace: Espace }) {
  const utilisateur = useUtilisateurConnecte()
  const [ouvert, setOuvert] = useState(false)

  if (ouvert) return <FormulaireComplet espace={espace} onFermer={() => setOuvert(false)} />

  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-encre pt-5">
      <Avatar nom={utilisateur.nom} photo={utilisateur.photo_url} />
      <button
        type="button"
        aria-label="Nouvelle publication"
        onClick={() => setOuvert(true)}
        className="min-h-[46px] flex-[1_1_260px] cursor-text border-b border-encre text-left text-[17px] text-encre-douce hover:text-encre"
      >
        Partager une lecture, un avis, une découverte…
      </button>
      <Bouton
        variante="sombre"
        onClick={() => setOuvert(true)}
        tabIndex={-1}
        aria-hidden="true"
        className="max-sm:hidden"
      >
        Publier
        <ArrowRight aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
      </Bouton>
    </div>
  )
}

function FormulaireComplet({ espace, onFermer }: { espace: Espace; onFermer: () => void }) {
  const utilisateur = useUtilisateurConnecte()
  const creation = useCreerPublication(espace)
  const livres = useChoixLivres()
  const [type, setType] = useState<TypePublication>('discussion')
  const [contenu, setContenu] = useState('')
  const [livreId, setLivreId] = useState('')
  const [contenuCite, setContenuCite] = useState('')
  const [appreciation, setAppreciation] = useState(0)

  const erreurs = creation.error instanceof ErreurApi ? creation.error.erreurs : {}
  const erreur = (champ: string) => erreurs[champ]?.[0]
  const avecLivre = LIVRE_POSSIBLE.includes(type) || type === 'note' || type === 'citation'

  const changerType = (nouveau: TypePublication) => {
    setType(nouveau)
    setContenuCite('')
    creation.reset()
  }

  const choisirLivre = (id: string) => {
    setLivreId(id)
    setContenuCite('')
    const livre = livres.data?.find((choix) => choix.livre_id === id)
    // Progression : on propose une première phrase, que l'on peut réécrire.
    if (type === 'progression' && livre && contenu.trim() === '') {
      setContenu(
        `J’en suis à la page ${livre.page_actuelle}${livre.nombre_pages ? ` sur ${livre.nombre_pages}` : ''}.`,
      )
    }
  }

  const publier = (evenement: FormEvent) => {
    evenement.preventDefault()
    creation.mutate(
      {
        type,
        contenu: contenu.trim(),
        livre_id: livreId || null,
        note_lecture_id: type === 'note' ? contenuCite || null : null,
        citation_id: type === 'citation' ? contenuCite || null : null,
        appreciation: type === 'avis' ? appreciation || null : null,
      },
      {
        onSuccess: () => {
          setContenu('')
          setLivreId('')
          setContenuCite('')
          setAppreciation(0)
        },
      },
    )
  }

  return (
    <form onSubmit={publier} noValidate className="flex flex-col gap-5 border-t border-encre pt-5">
      <fieldset>
        <legend className="mb-2.5 font-semibold">Que voulez-vous partager ?</legend>
        <div className="flex flex-wrap gap-2">
          {TYPES_PUBLICATION.map((option) => (
            <label
              key={option.type}
              title={option.aide}
              className={clsx(
                'inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-[14px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
                type === option.type
                  ? 'border-encre bg-encre text-white'
                  : 'border-ligne-forte bg-fond hover:border-encre',
              )}
            >
              <input
                type="radio"
                name="type-publication"
                value={option.type}
                checked={type === option.type}
                onChange={() => changerType(option.type)}
                className="sr-only"
              />
              {option.libelle}
            </label>
          ))}
        </div>
      </fieldset>

      {avecLivre && (
        <ListeDeroulante
          libelle="Livre"
          facultatif={!LIVRE_OBLIGATOIRE.includes(type) && type !== 'note' && type !== 'citation'}
          value={livreId}
          erreur={erreur('livre_id')}
          onChange={(evenement) => choisirLivre(evenement.target.value)}
        >
          <option value="">{livres.isPending ? 'Chargement…' : 'Choisir un livre'}</option>
          {livres.data?.map((livre) => (
            <option key={livre.id} value={livre.livre_id}>
              {livre.titre}
            </option>
          ))}
        </ListeDeroulante>
      )}

      {(type === 'note' || type === 'citation') && livreId && (
        <ChoixContenuCite
          type={type}
          espace={espace}
          livreId={livreId}
          valeur={contenuCite}
          onChange={setContenuCite}
          erreur={erreur(type === 'note' ? 'note_lecture_id' : 'citation_id')}
        />
      )}

      {type === 'avis' && (
        <div>
          <Etoiles valeur={appreciation} onChange={setAppreciation} />
          {erreur('appreciation') && (
            <p role="alert" className="mt-1 text-[13px] text-danger">
              {erreur('appreciation')}
            </p>
          )}
        </div>
      )}

      <ZoneTexte
        libelle="Votre texte"
        aide="Mise en forme simple : **gras**, *italique*, listes."
        rows={4}
        maxLength={10000}
        placeholder={PLACEHOLDERS[type]}
        value={contenu}
        erreur={erreur('contenu')}
        onChange={(evenement) => setContenu(evenement.target.value)}
      />

      {!utilisateur.email_verifie && (
        <Alerte ton="erreur" titre="Adresse e-mail à confirmer">
          Confirmez votre adresse e-mail pour publier.
        </Alerte>
      )}
      {creation.isError && Object.keys(erreurs).length === 0 && (
        <Alerte ton="erreur">{creation.error.message}</Alerte>
      )}
      {creation.isSuccess && creation.data.statut === 'en_attente' && (
        <Alerte ton="succes" titre="Publication envoyée">
          Elle sera visible des membres dès qu’un modérateur l’aura validée.
        </Alerte>
      )}

      <div className="flex flex-wrap gap-3">
        <Bouton
          type="submit"
          enCours={creation.isPending}
          disabled={!utilisateur.email_verifie || contenu.trim() === ''}
        >
          Publier
        </Bouton>
        <Bouton variante="fantome" onClick={onFermer}>
          Annuler
        </Bouton>
      </div>
    </form>
  )
}

interface ProprietesChoix {
  espace: Espace
  livreId: string
  valeur: string
  onChange: (id: string) => void
  erreur?: string
}

/** Notes ou citations du livre déjà visibles dans l'espace (on ne divulgue rien de privé). */
function ChoixContenuCite({
  type,
  ...proprietes
}: ProprietesChoix & { type: 'note' | 'citation' }) {
  return type === 'note' ? <ChoixNote {...proprietes} /> : <ChoixCitation {...proprietes} />
}

function ChoixNote(proprietes: ProprietesChoix) {
  const notes = useNotes({ livre: proprietes.livreId, per_page: 50 })
  const options = (notes.data?.data ?? []).map((note) => ({
    contenu: note,
    texte: note.titre ?? note.contenu,
  }))

  return <ListeChoix {...proprietes} type="note" chargement={notes.isPending} options={options} />
}

function ChoixCitation(proprietes: ProprietesChoix) {
  const citations = useCitations({ livre: proprietes.livreId, per_page: 50 })
  const options = (citations.data?.data ?? []).map((citation) => ({
    contenu: citation,
    texte: citation.texte,
  }))

  return (
    <ListeChoix
      {...proprietes}
      type="citation"
      chargement={citations.isPending}
      options={options}
    />
  )
}

function ListeChoix({
  type,
  espace,
  valeur,
  onChange,
  erreur,
  chargement,
  options,
}: ProprietesChoix & {
  type: 'note' | 'citation'
  chargement: boolean
  options: { contenu: ContenuPartageable; texte: string }[]
}) {
  const visibles = options.filter(
    ({ contenu }) =>
      contenu.visibilite === 'publique' ||
      (espace !== null &&
        contenu.visibilite === 'communaute' &&
        contenu.communaute?.slug === espace),
  )

  if (chargement) return <p className="text-encre-douce">Chargement…</p>

  if (visibles.length === 0) {
    return (
      <Alerte titre={type === 'note' ? 'Aucune note partageable' : 'Aucune citation partageable'}>
        Seules vos {type === 'note' ? 'notes' : 'citations'} de ce livre déjà{' '}
        {espace ? 'partagées avec cette communauté ou ' : ''}publiques peuvent être citées ici.{' '}
        <Link to="/notes">Gérer mes notes</Link>
      </Alerte>
    )
  }

  return (
    <ListeDeroulante
      libelle={type === 'note' ? 'Note à partager' : 'Citation à partager'}
      value={valeur}
      erreur={erreur}
      onChange={(evenement) => onChange(evenement.target.value)}
    >
      <option value="">Choisir…</option>
      {visibles.map(({ contenu, texte }) => (
        <option key={contenu.id} value={contenu.id}>
          {contenu.page !== null ? `p. ${contenu.page} — ` : ''}
          {texte.length > 80 ? `${texte.slice(0, 80)}…` : texte}
        </option>
      ))}
    </ListeDeroulante>
  )
}
