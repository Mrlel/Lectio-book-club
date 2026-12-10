import { clsx } from 'clsx'
import { Clock, MailCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Badge } from '@/components/ui/Badge'
import { Bouton } from '@/components/ui/Bouton'
import { ZoneTexte } from '@/components/ui/Champ'
import { Modale } from '@/components/ui/Modale'
import type { CommunautePublique } from '@/types/api'
import { useAnnulerDemande, useDemanderAdhesion } from '../api'

/**
 * Ce qu'un non-membre peut faire pour rejoindre une communauté publique :
 * demander (mode « sur demande »), suivre sa demande, ou attendre une invitation.
 */
export function ActionAdhesion({
  communaute,
  compacte = false,
}: {
  communaute: CommunautePublique
  compacte?: boolean
}) {
  const [ouverte, setOuverte] = useState(false)
  const annulation = useAnnulerDemande()

  if (communaute.est_membre || !communaute.mode_adhesion) return null

  // Au-dessus du lien qui couvre la carte (after:inset-0).
  const classes = clsx('relative z-10', compacte && 'min-h-10 px-3.5 text-sm')

  if (communaute.ma_demande) {
    return (
      <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent">
          <Clock aria-hidden="true" className="size-4" />
          Demande envoyée
        </span>
        <button
          type="button"
          disabled={annulation.isPending}
          onClick={() => communaute.ma_demande && annulation.mutate(communaute.ma_demande.id)}
          className="text-[13px] text-encre-douce underline hover:text-encre disabled:opacity-60"
          aria-label={`Annuler ma demande pour ${communaute.nom}`}
        >
          Annuler
        </button>
        {annulation.isError && (
          <span role="alert" className="w-full text-[13px] text-danger">
            {annulation.error.message}
          </span>
        )}
      </div>
    )
  }

  if (communaute.mode_adhesion === 'sur_invitation') {
    return (
      <span className="relative z-10 inline-flex items-center gap-1.5">
        <MailCheck aria-hidden="true" className="size-4 text-encre-douce" />
        <Badge ton="vide">Sur invitation</Badge>
      </span>
    )
  }

  return (
    <>
      <Bouton
        variante={compacte ? 'secondaire' : 'primaire'}
        onClick={() => setOuverte(true)}
        className={classes}
        icone={<UserPlus aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
        aria-label={compacte ? `Demander à rejoindre ${communaute.nom}` : undefined}
      >
        Demander à rejoindre
      </Bouton>
      <ModaleDemande communaute={communaute} ouverte={ouverte} onFermer={() => setOuverte(false)} />
    </>
  )
}

function ModaleDemande({
  communaute,
  ouverte,
  onFermer,
}: {
  communaute: CommunautePublique
  ouverte: boolean
  onFermer: () => void
}) {
  const demande = useDemanderAdhesion(communaute.slug)
  const [message, setMessage] = useState('')

  const fermer = () => {
    setMessage('')
    demande.reset()
    onFermer()
  }

  return (
    <Modale
      ouverte={ouverte}
      onFermer={fermer}
      titre={`Rejoindre ${communaute.nom}`}
      description="Un responsable de la communauté examinera votre demande. Vous pourrez l’annuler tant qu’elle est en attente."
      actions={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton
            enCours={demande.isPending}
            onClick={() => demande.mutate(message.trim() || null, { onSuccess: fermer })}
          >
            Envoyer la demande
          </Bouton>
        </>
      }
    >
      <ZoneTexte
        libelle="Un mot pour vous présenter"
        facultatif
        aide="Ce que vous lisez, ce qui vous amène… (500 caractères au plus)"
        maxLength={500}
        rows={4}
        value={message}
        onChange={(evenement) => setMessage(evenement.target.value)}
      />
      {demande.isError && <Alerte ton="erreur">{demande.error.message}</Alerte>}
    </Modale>
  )
}
