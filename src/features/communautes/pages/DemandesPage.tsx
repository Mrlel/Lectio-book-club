import { Check, Inbox, X } from 'lucide-react'
import { useState } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Bouton } from '@/components/ui/Bouton'
import { ZoneTexte } from '@/components/ui/Champ'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { SqueletteListe } from '@/components/ui/Squelette'
import { dateLongue } from '@/lib/format'
import type { DemandeAdhesion } from '@/types/api'
import { useDemandes, useTraiterDemande } from '../api'
import { useCommunauteCourante } from '../contexte'
import { peut } from '../roles'

/** Demandes d'adhésion en attente, à accepter ou refuser. */
export function DemandesPage() {
  const communaute = useCommunauteCourante()
  const demandes = useDemandes(communaute.slug)
  const [aRefuser, setARefuser] = useState<DemandeAdhesion | null>(null)

  if (!peut(communaute, 'membres.gerer_demandes')) {
    return (
      <EtatVide icone={Inbox} titre="Section réservée">
        Seuls les responsables de la communauté traitent les demandes d’adhésion.
      </EtatVide>
    )
  }

  if (demandes.isPending) return <SqueletteListe avecVignette libelle="Chargement des demandes…" />
  if (demandes.isError) {
    return (
      <ErreurChargement
        message={demandes.error.message}
        onReessayer={() => void demandes.refetch()}
      />
    )
  }

  if (demandes.data.length === 0) {
    return (
      <EtatVide icone={Inbox} titre="Aucune demande en attente">
        Les lecteurs qui demandent à rejoindre {communaute.nom} apparaîtront ici.
      </EtatVide>
    )
  }

  return (
    <>
      <ul className="cascade flex max-w-3xl flex-col border border-ligne">
        {demandes.data.map((demande) => (
          <LigneDemande key={demande.id} demande={demande} onRefuser={() => setARefuser(demande)} />
        ))}
      </ul>
      <ModaleRefus demande={aRefuser} onFermer={() => setARefuser(null)} />
    </>
  )
}

function LigneDemande({ demande, onRefuser }: { demande: DemandeAdhesion; onRefuser: () => void }) {
  const communaute = useCommunauteCourante()
  const traitement = useTraiterDemande(communaute.slug)
  const nom = demande.utilisateur?.nom ?? 'Lecteur'

  return (
    <li className="flex flex-col gap-3 border-t border-ligne px-5 py-4 first:border-t-0">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar nom={nom} photo={demande.utilisateur?.photo_url} />
        <div className="min-w-40 flex-1">
          <p className="font-semibold">{nom}</p>
          <p className="text-[13px] text-encre-douce">
            @{demande.utilisateur?.pseudo} · demande du {dateLongue(demande.cree_le)}
          </p>
        </div>
        <div className="flex gap-2">
          <Bouton
            enCours={traitement.isPending && traitement.variables.decision === 'accept'}
            disabled={traitement.isPending}
            onClick={() => traitement.mutate({ id: demande.id, decision: 'accept' })}
            className="min-h-10 px-3.5 text-sm"
            aria-label={`Accepter ${nom}`}
            icone={<Check aria-hidden="true" className="size-4.5" />}
          >
            Accepter
          </Bouton>
          <Bouton
            variante="secondaire"
            disabled={traitement.isPending}
            onClick={onRefuser}
            className="min-h-10 px-3.5 text-sm"
            aria-label={`Refuser ${nom}`}
            icone={<X aria-hidden="true" className="size-4.5" />}
          >
            Refuser
          </Bouton>
        </div>
      </div>
      {demande.message && (
        <blockquote className="border-l-2 border-ligne-forte pl-4 whitespace-pre-line text-encre-douce italic">
          {demande.message}
        </blockquote>
      )}
      {traitement.isError && <Alerte ton="erreur">{traitement.error.message}</Alerte>}
    </li>
  )
}

function ModaleRefus({
  demande,
  onFermer,
}: {
  demande: DemandeAdhesion | null
  onFermer: () => void
}) {
  const communaute = useCommunauteCourante()
  const traitement = useTraiterDemande(communaute.slug)
  const [motif, setMotif] = useState('')

  const fermer = () => {
    setMotif('')
    traitement.reset()
    onFermer()
  }

  return (
    <Modale
      ouverte={demande !== null}
      onFermer={fermer}
      titre={`Refuser la demande de ${demande?.utilisateur?.nom ?? ''} ?`}
      description="Le lecteur verra que sa demande a été refusée, avec votre motif s’il y en a un. Il pourra en refaire une plus tard."
      actions={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton
            variante="danger"
            enCours={traitement.isPending}
            onClick={() =>
              demande &&
              traitement.mutate(
                { id: demande.id, decision: 'reject', motif: motif.trim() || null },
                { onSuccess: fermer },
              )
            }
          >
            Refuser
          </Bouton>
        </>
      }
    >
      <ZoneTexte
        libelle="Motif"
        facultatif
        maxLength={300}
        rows={3}
        value={motif}
        onChange={(evenement) => setMotif(evenement.target.value)}
      />
      {traitement.isError && <Alerte ton="erreur">{traitement.error.message}</Alerte>}
    </Modale>
  )
}
