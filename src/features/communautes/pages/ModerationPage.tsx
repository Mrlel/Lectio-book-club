import { History, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Bouton } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { SqueletteListe } from '@/components/ui/Squelette'
import { dateLongue, ilYA, pluriel } from '@/lib/format'
import type { MembreExclu } from '@/types/api'
import { Link } from 'react-router'
import {
  lienPublication,
  useFil,
  useSignalements,
  useTraiterSignalement,
} from '@/features/publications/api'
import { CartePublication } from '@/features/publications/components/CartePublication'
import { useExclus, useJournal, useLeverExclusion } from '../api'
import { useCommunauteCourante } from '../contexte'
import { peut } from '../roles'

/**
 * Modération des membres : exclusions et journal d'activité.
 * La modération des contenus (signalements) viendra avec les publications.
 */
export function ModerationPage() {
  const communaute = useCommunauteCourante()
  const exclusions = peut(communaute, 'membres.exclure')
  const journal = peut(communaute, 'communaute.consulter_journal')
  const signalements = peut(communaute, 'signalements.traiter')
  const publications = peut(communaute, 'publications.moderer')

  if (!exclusions && !journal && !signalements && !publications) {
    return (
      <EtatVide icone={History} titre="Section réservée">
        La modération est réservée aux responsables de la communauté.
      </EtatVide>
    )
  }

  return (
    <div className="flex flex-col gap-14">
      {(signalements || publications) && (
        <div className="grid items-start gap-12 lg:grid-cols-2">
          {signalements && <ContenusSignales />}
          {publications && <PublicationsEnAttente />}
        </div>
      )}
      {(exclusions || journal) && (
        <div className="grid items-start gap-12 lg:grid-cols-2">
          {exclusions && <MembresExclus />}
          {journal && <Journal />}
        </div>
      )}
    </div>
  )
}

/** Signalements en attente, un par contenu : masquer le contenu ou le laisser visible. */
function ContenusSignales() {
  const communaute = useCommunauteCourante()
  const signalements = useSignalements(communaute.slug)
  const traitement = useTraiterSignalement(communaute.slug)

  return (
    <Carte titre="Signalements" aparte={signalements.data?.length || undefined}>
      {signalements.isPending ? (
        <SqueletteListe nombre={2} libelle="Chargement des signalements…" />
      ) : signalements.isError ? (
        <ErreurChargement
          message={signalements.error.message}
          onReessayer={() => void signalements.refetch()}
        />
      ) : signalements.data.length === 0 ? (
        <p className="text-encre-douce">Aucun signalement en attente.</p>
      ) : (
        <ul className="cascade">
          {signalements.data.map((signale) => (
            <li
              key={signale.id}
              className="flex flex-col gap-2.5 border-b border-ligne py-4 first:pt-0"
            >
              <p className="text-[13px] text-encre-douce">
                {signale.cible.type === 'publication' ? 'Publication' : 'Commentaire'}
                {signale.cible.auteur && ` de ${signale.cible.auteur.nom}`} ·{' '}
                {pluriel(signale.nombre, 'signalement')}
              </p>
              {signale.cible.extrait ? (
                <blockquote className="border-l-2 border-ligne-forte pl-3 whitespace-pre-line">
                  {signale.cible.extrait}
                </blockquote>
              ) : (
                <p className="text-encre-douce italic">Ce contenu a été supprimé.</p>
              )}
              <ul className="flex flex-col gap-1 text-[14px]">
                {signale.motifs.map((motif, index) => (
                  <li key={index}>
                    <span className="font-semibold">{motif.libelle}</span>
                    {motif.details && <span className="text-encre-douce"> — {motif.details}</span>}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2">
                {signale.cible.existe && signale.cible.publication_id && (
                  <Link
                    to={lienPublication(communaute.slug, signale.cible.publication_id)}
                    className="mr-2 text-[14px]"
                  >
                    Voir dans le fil
                  </Link>
                )}
                {signale.cible.existe && (
                  <Bouton
                    variante="danger"
                    className="min-h-10 px-3 text-sm"
                    disabled={traitement.isPending}
                    onClick={() => traitement.mutate({ id: signale.id, decision: 'masquer' })}
                  >
                    Masquer le contenu
                  </Bouton>
                )}
                <Bouton
                  variante="secondaire"
                  className="min-h-10 px-3 text-sm"
                  disabled={traitement.isPending}
                  onClick={() => traitement.mutate({ id: signale.id, decision: 'rejeter' })}
                >
                  {signale.cible.existe ? 'Laisser visible' : 'Classer'}
                </Bouton>
              </div>
            </li>
          ))}
        </ul>
      )}
      {traitement.isError && <Alerte ton="erreur">{traitement.error.message}</Alerte>}
    </Carte>
  )
}

/** Publications soumises à validation (modération préalable). */
function PublicationsEnAttente() {
  const communaute = useCommunauteCourante()
  const fil = useFil(communaute.slug, { statut: 'en_attente' })
  const publications = fil.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <Carte titre="Publications à valider" aparte={publications.length || undefined}>
      {fil.isPending ? (
        <SqueletteListe nombre={2} avecVignette libelle="Chargement des publications…" />
      ) : fil.isError ? (
        <ErreurChargement message={fil.error.message} onReessayer={() => void fil.refetch()} />
      ) : publications.length === 0 ? (
        <p className="text-encre-douce">
          Aucune publication en attente
          {communaute.mes_permissions?.includes('communaute.modifier')
            ? ' (la validation préalable se règle dans les paramètres).'
            : '.'}
        </p>
      ) : (
        <div className="cascade">
          {publications.map((publication) => (
            <CartePublication
              key={publication.id}
              publication={publication}
              espace={communaute.slug}
            />
          ))}
        </div>
      )}
    </Carte>
  )
}

function MembresExclus() {
  const communaute = useCommunauteCourante()
  const exclus = useExclus(communaute.slug)
  const [aReintegrer, setAReintegrer] = useState<MembreExclu | null>(null)

  return (
    <Carte titre="Membres exclus">
      {exclus.isPending ? (
        <SqueletteListe nombre={2} avecVignette libelle="Chargement des membres exclus…" />
      ) : exclus.isError ? (
        <ErreurChargement
          message={exclus.error.message}
          onReessayer={() => void exclus.refetch()}
        />
      ) : exclus.data.length === 0 ? (
        <p className="text-encre-douce">Personne n’est exclu de cette communauté.</p>
      ) : (
        <ul className="cascade">
          {exclus.data.map((membre) => (
            <li
              key={membre.id}
              className="flex flex-wrap items-start gap-3 border-b border-ligne py-4 first:pt-0"
            >
              <Avatar nom={membre.utilisateur.nom} photo={membre.utilisateur.photo_url} />
              <div className="min-w-40 flex-1">
                <p className="font-semibold">{membre.utilisateur.nom}</p>
                <p className="text-[13px] text-encre-douce">
                  Exclu{membre.exclu_le && ` le ${dateLongue(membre.exclu_le)}`}
                  {membre.exclu_par?.nom && ` par ${membre.exclu_par.nom}`}
                </p>
                {membre.motif && <p className="mt-1 text-[13px]">Motif : {membre.motif}</p>}
              </div>
              <Bouton
                variante="secondaire"
                onClick={() => setAReintegrer(membre)}
                className="min-h-10 px-3 text-sm"
                aria-label={`Lever l’exclusion de ${membre.utilisateur.nom}`}
                icone={<UserCheck aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
              >
                Lever l’exclusion
              </Bouton>
            </li>
          ))}
        </ul>
      )}
      <ModaleLevee membre={aReintegrer} onFermer={() => setAReintegrer(null)} />
    </Carte>
  )
}

function ModaleLevee({ membre, onFermer }: { membre: MembreExclu | null; onFermer: () => void }) {
  const communaute = useCommunauteCourante()
  const levee = useLeverExclusion(communaute.slug)

  return (
    <Modale
      ouverte={membre !== null}
      onFermer={onFermer}
      titre={`Lever l’exclusion de ${membre?.utilisateur.nom ?? ''} ?`}
      description="Il ne redevient pas membre d’office : il pourra de nouveau être invité ou demander à rejoindre."
      actions={
        <>
          <Bouton variante="secondaire" onClick={onFermer}>
            Annuler
          </Bouton>
          <Bouton
            enCours={levee.isPending}
            onClick={() => membre && levee.mutate(membre.id, { onSuccess: onFermer })}
          >
            Lever l’exclusion
          </Bouton>
        </>
      }
    >
      {levee.isError && <Alerte ton="erreur">{levee.error.message}</Alerte>}
    </Modale>
  )
}

function Journal() {
  const communaute = useCommunauteCourante()
  const journal = useJournal(communaute.slug)
  const entrees = journal.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <Carte titre="Journal d’activité">
      {journal.isPending ? (
        <SqueletteListe nombre={5} libelle="Chargement du journal…" />
      ) : journal.isError ? (
        <ErreurChargement
          message={journal.error.message}
          onReessayer={() => void journal.refetch()}
        />
      ) : entrees.length === 0 ? (
        <p className="text-encre-douce">Aucune activité enregistrée.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <ol className="cascade">
            {entrees.map((entree) => (
              <li key={entree.id} className="border-b border-ligne py-3 first:pt-0">
                <p>
                  <span className="font-semibold">{entree.acteur?.nom ?? 'Un ancien membre'}</span>{' '}
                  {entree.libelle}
                  {entree.cible && <span className="font-semibold"> {entree.cible}</span>}
                </p>
                <p className="text-[13px] text-encre-douce">
                  <time dateTime={entree.le}>{ilYA(entree.le)}</time>
                </p>
              </li>
            ))}
          </ol>
          {journal.hasNextPage && (
            <Bouton
              variante="secondaire"
              className="self-start"
              onClick={() => void journal.fetchNextPage()}
              enCours={journal.isFetchingNextPage}
            >
              Afficher plus
            </Bouton>
          )}
        </div>
      )}
    </Carte>
  )
}
