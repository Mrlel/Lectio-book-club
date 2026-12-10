import { Eye, EyeOff, Flag, PenLine, Reply, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Bouton } from '@/components/ui/Bouton'
import { ZoneTexte } from '@/components/ui/Champ'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { Modale } from '@/components/ui/Modale'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ilYA, pluriel } from '@/lib/format'
import type { Commentaire, Publication } from '@/types/api'
import type { Espace } from '../api'
import { useActionCommentaire, useCommentaires, useCommenter } from '../api'
import { BarreReactions } from './BarreReactions'
import { ModaleSignalement } from './ModaleSignalement'

const ACTION =
  'inline-flex min-h-9 items-center gap-1.5 px-1.5 text-[13px] text-encre-douce hover:text-encre'

/** Commentaires d'une publication : un niveau de réponses. */
export function FilCommentaires({
  publication,
  espace,
}: {
  publication: Publication
  espace: Espace
}) {
  const commentaires = useCommentaires(espace, publication.id)
  const [signale, setSignale] = useState<string | null>(null)
  const liste = commentaires.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <section aria-labelledby="titre-commentaires" className="flex flex-col gap-6">
      <h2 id="titre-commentaires" className="titre-display text-[28px]">
        {publication.nombre_commentaires > 0
          ? pluriel(publication.nombre_commentaires, 'commentaire')
          : 'Commentaires'}
      </h2>

      {publication.actions.interagir && (
        <NouveauCommentaire espace={espace} publicationId={publication.id} />
      )}

      {commentaires.isPending ? (
        <SqueletteListe nombre={3} avecVignette libelle="Chargement des commentaires…" />
      ) : commentaires.isError ? (
        <ErreurChargement
          message={commentaires.error.message}
          onReessayer={() => void commentaires.refetch()}
        />
      ) : liste.length === 0 ? (
        <p className="text-encre-douce">Aucun commentaire pour l’instant.</p>
      ) : (
        <ol className="cascade flex flex-col">
          {liste.map((commentaire) => (
            <li key={commentaire.id} className="border-t border-ligne py-4">
              <LigneCommentaire
                commentaire={commentaire}
                espace={espace}
                publication={publication}
                onSignaler={setSignale}
              />
              {commentaire.reponses && commentaire.reponses.length > 0 && (
                <ol className="mt-3 ml-5 flex flex-col gap-3 border-l-2 border-ligne pl-5">
                  {commentaire.reponses.map((reponse) => (
                    <li key={reponse.id}>
                      <LigneCommentaire
                        commentaire={reponse}
                        espace={espace}
                        publication={publication}
                        onSignaler={setSignale}
                        racineId={commentaire.id}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
      {commentaires.hasNextPage && (
        <Bouton
          variante="secondaire"
          className="self-start"
          onClick={() => void commentaires.fetchNextPage()}
          enCours={commentaires.isFetchingNextPage}
        >
          Commentaires suivants
        </Bouton>
      )}

      <ModaleSignalement
        espace={espace}
        cible={signale ? { type: 'comments', id: signale } : null}
        onFermer={() => setSignale(null)}
      />
    </section>
  )
}

function NouveauCommentaire({
  espace,
  publicationId,
  parentId = null,
  onTermine,
}: {
  espace: Espace
  publicationId: string
  parentId?: string | null
  onTermine?: () => void
}) {
  const commenter = useCommenter(espace, publicationId)
  const [contenu, setContenu] = useState('')

  const envoyer = (evenement: FormEvent) => {
    evenement.preventDefault()
    commenter.mutate(
      { contenu: contenu.trim(), parentId },
      {
        onSuccess: () => {
          setContenu('')
          onTermine?.()
        },
      },
    )
  }

  return (
    <form onSubmit={envoyer} noValidate className="flex flex-col gap-3">
      <ZoneTexte
        libelle={parentId ? 'Votre réponse' : 'Votre commentaire'}
        rows={parentId ? 2 : 3}
        maxLength={3000}
        value={contenu}
        onChange={(evenement) => setContenu(evenement.target.value)}
      />
      {commenter.isError && <Alerte ton="erreur">{commenter.error.message}</Alerte>}
      <div className="flex gap-2">
        <Bouton type="submit" enCours={commenter.isPending} disabled={contenu.trim() === ''}>
          {parentId ? 'Répondre' : 'Commenter'}
        </Bouton>
        {onTermine && (
          <Bouton variante="secondaire" onClick={onTermine}>
            Annuler
          </Bouton>
        )}
      </div>
    </form>
  )
}

function LigneCommentaire({
  commentaire,
  espace,
  publication,
  onSignaler,
  racineId,
}: {
  commentaire: Commentaire
  espace: Espace
  publication: Publication
  onSignaler: (id: string) => void
  /** Réponse : on répond dans le fil du commentaire d'origine. */
  racineId?: string
}) {
  const [repondre, setRepondre] = useState(false)
  const [edition, setEdition] = useState(false)
  const [aSupprimer, setASupprimer] = useState(false)
  const action = useActionCommentaire(espace)
  const [contenu, setContenu] = useState(commentaire.contenu ?? '')
  const nom = commentaire.auteur?.nom ?? 'Ancien membre'
  const masque = commentaire.statut === 'masque'

  return (
    <article aria-label={`Commentaire de ${nom}`} className="flex gap-3">
      <Avatar nom={nom} photo={commentaire.auteur?.photo_url} taille="petite" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-[14px]">
          <span className="font-semibold">{nom}</span>
          <span className="text-encre-douce">
            {' · '}
            <time dateTime={commentaire.cree_le}>{ilYA(commentaire.cree_le)}</time>
            {commentaire.modifie && ' · modifié'}
          </span>
        </p>

        {edition ? (
          <div className="flex flex-col gap-2">
            <ZoneTexte
              libelle="Modifier le commentaire"
              rows={2}
              maxLength={3000}
              value={contenu}
              onChange={(evenement) => setContenu(evenement.target.value)}
            />
            <div className="flex gap-2">
              <Bouton
                enCours={action.isPending}
                disabled={contenu.trim() === ''}
                onClick={() =>
                  action.mutate(
                    { id: commentaire.id, action: 'modifier', contenu: contenu.trim() },
                    { onSuccess: () => setEdition(false) },
                  )
                }
              >
                Enregistrer
              </Bouton>
              <Bouton variante="secondaire" onClick={() => setEdition(false)}>
                Annuler
              </Bouton>
            </div>
          </div>
        ) : commentaire.contenu === null ? (
          <p className="text-encre-douce italic">Commentaire masqué par la modération.</p>
        ) : (
          <>
            {masque && (
              <p className="etiquette text-danger">
                Masqué par la modération — visible de vous seul
              </p>
            )}
            <p className="whitespace-pre-line">{commentaire.contenu}</p>
          </>
        )}

        <BarreReactions
          espace={espace}
          cible="comments"
          id={commentaire.id}
          reactions={commentaire.reactions}
          actif={commentaire.actions.interagir && publication.actions.interagir}
          compacte
        />

        <div className="flex flex-wrap gap-x-1">
          {publication.actions.interagir && !masque && (
            <button type="button" className={ACTION} onClick={() => setRepondre(!repondre)}>
              <Reply aria-hidden="true" className="size-4" /> Répondre
            </button>
          )}
          {commentaire.actions.modifier && !edition && (
            <button type="button" className={ACTION} onClick={() => setEdition(true)}>
              <PenLine aria-hidden="true" className="size-4" /> Modifier
            </button>
          )}
          {commentaire.actions.supprimer && (
            <button type="button" className={ACTION} onClick={() => setASupprimer(true)}>
              <Trash2 aria-hidden="true" className="size-4" /> Supprimer
            </button>
          )}
          {commentaire.actions.signaler && (
            <button type="button" className={ACTION} onClick={() => onSignaler(commentaire.id)}>
              <Flag aria-hidden="true" className="size-4" /> Signaler
            </button>
          )}
          {commentaire.actions.moderer && (
            <button
              type="button"
              className={ACTION}
              disabled={action.isPending}
              onClick={() =>
                action.mutate({ id: commentaire.id, action: masque ? 'retablir' : 'masquer' })
              }
            >
              {masque ? (
                <Eye aria-hidden="true" className="size-4" />
              ) : (
                <EyeOff aria-hidden="true" className="size-4" />
              )}
              {masque ? 'Rétablir' : 'Masquer'}
            </button>
          )}
        </div>
        {action.isError && <Alerte ton="erreur">{action.error.message}</Alerte>}

        {repondre && (
          <div className="mt-2">
            <NouveauCommentaire
              espace={espace}
              publicationId={publication.id}
              parentId={racineId ?? commentaire.id}
              onTermine={() => setRepondre(false)}
            />
          </div>
        )}
      </div>

      <Modale
        ouverte={aSupprimer}
        onFermer={() => setASupprimer(false)}
        titre="Supprimer ce commentaire ?"
        description="Ses réponses seront supprimées aussi."
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setASupprimer(false)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={action.isPending}
              onClick={() =>
                action.mutate(
                  { id: commentaire.id, action: 'supprimer' },
                  { onSuccess: () => setASupprimer(false) },
                )
              }
            >
              Supprimer
            </Bouton>
          </>
        }
      />
    </article>
  )
}
