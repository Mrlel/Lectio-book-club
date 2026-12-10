import { useNavigate } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { pluriel } from '@/lib/format'
import type { InvitationRecue } from '@/types/api'
import { useInvitationsRecues, useRepondreInvitation } from '../api'

/** Boutons Accepter / Décliner d'une invitation reçue. */
export function ReponseInvitation({ invitation }: { invitation: InvitationRecue }) {
  const reponse = useRepondreInvitation()
  const navigate = useNavigate()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Bouton
          className="min-h-10 px-4 text-sm"
          enCours={reponse.isPending && reponse.variables.accepter}
          disabled={reponse.isPending}
          onClick={() =>
            reponse.mutate(
              { id: invitation.id, accepter: true },
              {
                onSuccess: (communaute) =>
                  communaute && navigate(`/communautes/${communaute.slug}`),
              },
            )
          }
        >
          Rejoindre
        </Bouton>
        <Bouton
          variante="secondaire"
          className="min-h-10 px-4 text-sm"
          enCours={reponse.isPending && !reponse.variables.accepter}
          disabled={reponse.isPending}
          onClick={() => reponse.mutate({ id: invitation.id, accepter: false })}
        >
          Décliner
        </Bouton>
      </div>
      {reponse.isError && <Alerte ton="erreur">{reponse.error.message}</Alerte>}
    </div>
  )
}

/** Les invitations qui m'attendent (page des communautés). */
export function InvitationsRecues() {
  const invitations = useInvitationsRecues()
  if (!invitations.data?.length) return null

  return (
    <Carte titre="Invitations reçues" aparte={invitations.data.length}>
      <ul className="cascade flex flex-col">
        {invitations.data.map((invitation) => (
          <li
            key={invitation.id}
            className="flex flex-wrap items-center justify-between gap-4 border-b border-ligne py-4 first:pt-0"
          >
            <div className="min-w-0">
              <p className="font-semibold">{invitation.communaute.nom}</p>
              <p className="text-[14px] text-encre-douce">
                {invitation.invite_par ? `Invitation de ${invitation.invite_par} · ` : ''}
                {pluriel(invitation.communaute.nombre_membres, 'membre')}
              </p>
            </div>
            <ReponseInvitation invitation={invitation} />
          </li>
        ))}
      </ul>
    </Carte>
  )
}
