import { clsx } from 'clsx'
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Eye,
  EyeOff,
  Flag,
  MessageCircle,
  PenLine,
  Pin,
  PinOff,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { MenuActions } from '@/components/ui/MenuActions'
import { Avatar } from '@/components/ui/Avatar'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte, ZoneTexte } from '@/components/ui/Champ'
import { Modale } from '@/components/ui/Modale'
import { TexteMarkdown } from '@/components/ui/TexteMarkdown'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import { ilYA, pluriel } from '@/lib/format'
import type { Publication } from '@/types/api'
import type { ActionModeration, Espace } from '../api'
import {
  lienPublication,
  useFavori,
  useModererPublication,
  useModifierPublication,
  useSupprimerPublication,
} from '../api'
import { libelleType } from '../libelles'
import { BarreReactions } from './BarreReactions'
import { Etoiles } from './Etoiles'
import { ModaleSignalement } from './ModaleSignalement'

const ACTION_DISCRETE =
  'inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-encre-douce no-underline hover:text-encre disabled:opacity-60'

/**
 * Une publication dans un fil ou seule. `espace` : celui de la publication
 * (slug de communauté, ou null pour l'espace public).
 */
export function CartePublication({
  publication,
  espace,
  detail = false,
}: {
  publication: Publication
  espace: Espace
  /** Page de la publication : pas de lien vers elle-même. */
  detail?: boolean
}) {
  const [edition, setEdition] = useState(false)
  const [aSupprimer, setASupprimer] = useState(false)
  const [aMasquer, setAMasquer] = useState(false)
  const [signaler, setSignaler] = useState(false)
  const moderation = useModererPublication(espace)
  const lien = lienPublication(espace, publication.id)
  const { actions } = publication
  const nomAuteur = publication.auteur?.nom ?? 'Ancien membre'

  const moderer = (action: ActionModeration) => moderation.mutate({ id: publication.id, action })

  return (
    <article
      aria-label={`Publication de ${nomAuteur}`}
      className={clsx(
        'grid grid-cols-[36px_1fr] gap-x-3.5 border-t py-7 sm:grid-cols-[44px_1fr] sm:gap-x-[18px]',
        publication.epinglee ? 'border-t-2 border-t-accent' : 'border-ligne',
      )}
    >
      <Avatar nom={nomAuteur} photo={publication.auteur?.photo_url} />
      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-base font-semibold">
            {nomAuteur}
            {publication.est_auteur && (
              <span className="font-normal text-encre-douce"> (vous)</span>
            )}
          </p>
          <p className="etiquette text-encre-douce">
            {publication.epinglee && <span className="text-accent">Épinglée · </span>}
            {libelleType(publication.type)} ·{' '}
            <time dateTime={publication.cree_le}>{ilYA(publication.cree_le)}</time>
            {publication.modifie && ' · modifiée'}
            {publication.communaute && (
              <>
                {' · '}
                <Link to={`/communautes/${publication.communaute.slug}`}>
                  {publication.communaute.nom}
                </Link>
              </>
            )}
          </p>
        </header>

        {publication.statut === 'en_attente' && (
          <Alerte titre="En attente de validation">
            Les modérateurs doivent la valider avant que les autres membres la voient.
          </Alerte>
        )}
        {publication.statut === 'masquee' && (
          <Alerte ton="erreur" titre="Masquée par la modération">
            {publication.moderation?.motif ?? 'Elle n’est plus visible des autres lecteurs.'}
          </Alerte>
        )}

        {edition ? (
          <EditionPublication
            publication={publication}
            espace={espace}
            onTerminee={() => setEdition(false)}
          />
        ) : (
          <TexteMarkdown
            texte={publication.contenu}
            className="-mt-1.5 font-lecture text-[18px] leading-[1.55] sm:text-[20px]"
          />
        )}

        {publication.citation && (
          <figure className="border-l-2 border-encre pl-4">
            <blockquote className="font-lecture text-[19px] leading-normal italic">
              « {publication.citation.texte} »
            </blockquote>
            <figcaption className="mt-1 text-[14px] text-encre-douce">
              — {publication.citation.attribution}
              {publication.citation.page !== null && `, p. ${publication.citation.page}`}
            </figcaption>
          </figure>
        )}
        {publication.note && (
          <div className="border-l-2 border-ligne-forte pl-4">
            <p className="etiquette text-encre-douce">
              Note de lecture{publication.note.page !== null && ` · p. ${publication.note.page}`}
            </p>
            {publication.note.titre && (
              <p className="mt-1 font-semibold">{publication.note.titre}</p>
            )}
            <TexteMarkdown
              texte={publication.note.contenu}
              className="mt-1 text-[17px] leading-normal"
            />
          </div>
        )}

        {publication.livre && <LivreCite publication={publication} />}

        <footer className="-mt-1 flex flex-wrap items-center gap-x-3.5 sm:gap-x-5">
          <BarreReactions
            espace={espace}
            cible="posts"
            id={publication.id}
            reactions={publication.reactions}
            actif={actions.interagir}
          />
          <div className="contents">
            {detail ? (
              <span className={ACTION_DISCRETE}>
                <MessageCircle aria-hidden="true" className="size-4" />
                {pluriel(publication.nombre_commentaires, 'commentaire')}
              </span>
            ) : (
              <Link to={lien} className={ACTION_DISCRETE}>
                <MessageCircle aria-hidden="true" className="size-4" />
                {publication.nombre_commentaires > 0
                  ? pluriel(publication.nombre_commentaires, 'commentaire')
                  : 'Commenter'}
              </Link>
            )}
            {actions.interagir && <BoutonFavori publication={publication} espace={espace} />}
            <span className="flex-1" />
            <MenuActions
              libelle="Plus d’actions sur la publication"
              actions={[
                ...(actions.modifier && !edition
                  ? [
                      {
                        libelle: 'Modifier',
                        icone: <PenLine aria-hidden="true" />,
                        onChoisir: () => setEdition(true),
                      },
                    ]
                  : []),
                ...(actions.moderer && publication.statut === 'en_attente'
                  ? [
                      {
                        libelle: 'Valider',
                        icone: <Check aria-hidden="true" />,
                        onChoisir: () => moderer('approve'),
                        desactivee: moderation.isPending,
                      },
                    ]
                  : []),
                ...(actions.epingler && publication.statut === 'publiee'
                  ? [
                      {
                        libelle: publication.epinglee ? 'Désépingler' : 'Épingler',
                        icone: publication.epinglee ? (
                          <PinOff aria-hidden="true" />
                        ) : (
                          <Pin aria-hidden="true" />
                        ),
                        onChoisir: () => moderer(publication.epinglee ? 'unpin' : 'pin'),
                        desactivee: moderation.isPending,
                      },
                    ]
                  : []),
                ...(actions.moderer && publication.statut !== 'masquee'
                  ? [
                      {
                        libelle: 'Masquer',
                        icone: <EyeOff aria-hidden="true" />,
                        onChoisir: () => setAMasquer(true),
                      },
                    ]
                  : []),
                ...(actions.moderer && publication.statut === 'masquee'
                  ? [
                      {
                        libelle: 'Rétablir',
                        icone: <Eye aria-hidden="true" />,
                        onChoisir: () => moderer('restore'),
                        desactivee: moderation.isPending,
                      },
                    ]
                  : []),
                ...(actions.signaler
                  ? [
                      {
                        libelle: 'Signaler',
                        icone: <Flag aria-hidden="true" />,
                        onChoisir: () => setSignaler(true),
                      },
                    ]
                  : []),
                ...(actions.supprimer
                  ? [
                      {
                        libelle: 'Supprimer',
                        icone: <Trash2 aria-hidden="true" />,
                        onChoisir: () => setASupprimer(true),
                        danger: true,
                      },
                    ]
                  : []),
              ]}
            />
          </div>
          {moderation.isError && (
            <Alerte ton="erreur" className="basis-full">
              {moderation.error.message}
            </Alerte>
          )}
        </footer>
      </div>

      <ModaleSuppression
        publication={publication}
        espace={espace}
        ouverte={aSupprimer}
        onFermer={() => setASupprimer(false)}
      />
      <ModaleMasquage
        publication={publication}
        espace={espace}
        ouverte={aMasquer}
        onFermer={() => setAMasquer(false)}
      />
      <ModaleSignalement
        espace={espace}
        cible={signaler ? { type: 'posts', id: publication.id } : null}
        onFermer={() => setSignaler(false)}
      />
    </article>
  )
}

function LivreCite({ publication }: { publication: Publication }) {
  const livre = publication.livre!

  return (
    <div className="flex items-center gap-3.5 border-l-2 border-accent pl-3.5">
      <Couverture livre={livre} largeur={40} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{livre.titre}</p>
        {livre.auteurs.length > 0 && (
          <p className="text-[14px] text-encre-douce">{livre.auteurs.join(', ')}</p>
        )}
        {publication.appreciation !== null && (
          <Etoiles valeur={publication.appreciation} className="mt-1.5" />
        )}
        {publication.progression && (
          <div className="mt-2 max-w-72">
            <progress
              max={100}
              value={publication.progression.pourcentage ?? 0}
              aria-label="Progression partagée"
              className="block h-[3px] w-full appearance-none overflow-hidden bg-piste [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-piste [&::-webkit-progress-value]:bg-accent"
            />
            <p className="mt-1.5 etiquette text-encre-douce">
              p. {publication.progression.page}
              {publication.progression.total ? ` / ${publication.progression.total}` : ''}
              {publication.progression.pourcentage !== null &&
                ` · ${publication.progression.pourcentage} %`}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function BoutonFavori({ publication, espace }: { publication: Publication; espace: Espace }) {
  const favori = useFavori(espace, publication.id)
  const [enFavori, setEnFavori] = useState(publication.en_favori)
  const Icone = enFavori ? BookmarkCheck : Bookmark

  return (
    <button
      type="button"
      aria-pressed={enFavori}
      disabled={favori.isPending}
      onClick={() => favori.mutate(!enFavori, { onSuccess: setEnFavori })}
      className={clsx(ACTION_DISCRETE, enFavori && 'text-accent')}
    >
      <Icone aria-hidden="true" className="size-4" />
      {enFavori ? 'En favori' : 'Favori'}
    </button>
  )
}

function EditionPublication({
  publication,
  espace,
  onTerminee,
}: {
  publication: Publication
  espace: Espace
  onTerminee: () => void
}) {
  const modification = useModifierPublication(espace)
  const [contenu, setContenu] = useState(publication.contenu)
  const [appreciation, setAppreciation] = useState(publication.appreciation)

  return (
    <div className="flex flex-col gap-3">
      {publication.type === 'avis' && (
        <Etoiles valeur={appreciation ?? 0} onChange={setAppreciation} />
      )}
      <ZoneTexte
        libelle="Texte de la publication"
        rows={5}
        maxLength={10000}
        value={contenu}
        onChange={(evenement) => setContenu(evenement.target.value)}
      />
      {modification.isError && <Alerte ton="erreur">{modification.error.message}</Alerte>}
      <div className="flex gap-2">
        <Bouton
          enCours={modification.isPending}
          disabled={contenu.trim() === ''}
          onClick={() =>
            modification.mutate(
              {
                id: publication.id,
                contenu: contenu.trim(),
                ...(publication.type === 'avis' ? { appreciation } : {}),
              },
              { onSuccess: onTerminee },
            )
          }
        >
          Enregistrer
        </Bouton>
        <Bouton variante="secondaire" onClick={onTerminee}>
          Annuler
        </Bouton>
      </div>
    </div>
  )
}

function ModaleSuppression({
  publication,
  espace,
  ouverte,
  onFermer,
}: {
  publication: Publication
  espace: Espace
  ouverte: boolean
  onFermer: () => void
}) {
  const suppression = useSupprimerPublication(espace)

  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre="Supprimer cette publication ?"
      description={
        publication.est_auteur
          ? 'Elle disparaîtra, avec ses commentaires et ses réactions.'
          : 'Elle disparaîtra pour tous les membres. Cette action est journalisée.'
      }
      actions={
        <>
          <Bouton variante="secondaire" onClick={onFermer}>
            Annuler
          </Bouton>
          <Bouton
            variante="danger"
            enCours={suppression.isPending}
            onClick={() => suppression.mutate(publication.id, { onSuccess: onFermer })}
          >
            Supprimer
          </Bouton>
        </>
      }
    >
      {suppression.isError && <Alerte ton="erreur">{suppression.error.message}</Alerte>}
    </Modale>
  )
}

function ModaleMasquage({
  publication,
  espace,
  ouverte,
  onFermer,
}: {
  publication: Publication
  espace: Espace
  ouverte: boolean
  onFermer: () => void
}) {
  const moderation = useModererPublication(espace)
  const [motif, setMotif] = useState('')

  const fermer = () => {
    setMotif('')
    moderation.reset()
    onFermer()
  }

  return (
    <Modale
      ouverte={ouverte}
      onFermer={fermer}
      titre="Masquer cette publication ?"
      description="Elle ne sera plus visible des membres. Son auteur verra le motif. Vous pourrez la rétablir."
      actions={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton
            variante="danger"
            enCours={moderation.isPending}
            onClick={() =>
              moderation.mutate(
                { id: publication.id, action: 'hide', motif: motif.trim() || null },
                { onSuccess: fermer },
              )
            }
          >
            Masquer
          </Bouton>
        </>
      }
    >
      <ChampTexte
        libelle="Motif"
        facultatif
        maxLength={255}
        value={motif}
        onChange={(evenement) => setMotif(evenement.target.value)}
      />
      {moderation.isError && <Alerte ton="erreur">{moderation.error.message}</Alerte>}
    </Modale>
  )
}
