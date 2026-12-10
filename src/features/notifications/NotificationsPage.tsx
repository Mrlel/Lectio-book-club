import { clsx } from 'clsx'
import { BellOff, CheckCheck, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { OngletsFiltre } from '@/components/ui/Filtres'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ilYA } from '@/lib/format'
import type { NotificationLectio } from '@/types/api'
import type { EtatNotifications } from './api'
import {
  useInvitationsRecues,
  useLireNotification,
  useNotifications,
  useSupprimerNotification,
  useToutLire,
} from './api'
import { ReponseInvitation } from './components/InvitationsRecues'
import { decrire } from './texte'

/** Mes notifications : commentaires, réactions, adhésions, rappels d'objectifs. */
export function NotificationsPage() {
  const [etat, setEtat] = useState<EtatNotifications>('toutes')
  const notifications = useNotifications(etat)
  const toutLire = useToutLire()
  const liste = notifications.data?.pages.flatMap((page) => page.data) ?? []
  const nonLues = notifications.data?.pages[0]?.meta.non_lues ?? 0

  return (
    <>
      <EnTetePage
        titre="Notifications"
        sousTitre="Ce qui s’est passé autour de vos lectures et de vos cercles."
        actions={
          nonLues > 0 && (
            <Bouton
              variante="secondaire"
              icone={<CheckCheck aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
              enCours={toutLire.isPending}
              onClick={() => toutLire.mutate()}
            >
              Tout marquer comme lu
            </Bouton>
          )
        }
      />
      <div className="flex max-w-3xl flex-col gap-6">
        <OngletsFiltre
          legende="Afficher"
          valeur={etat}
          onChange={setEtat}
          options={[
            { code: 'toutes', libelle: 'Toutes' },
            { code: 'non_lues', libelle: 'Non lues', compte: nonLues },
          ]}
        />

        {notifications.isPending ? (
          <SqueletteListe avecVignette libelle="Chargement des notifications…" />
        ) : notifications.isError ? (
          <ErreurChargement
            message={notifications.error.message}
            onReessayer={() => void notifications.refetch()}
          />
        ) : liste.length === 0 ? (
          <EtatVide icone={BellOff} titre={etat === 'non_lues' ? 'Tout est lu' : 'Rien de neuf'}>
            Commentaires, réactions, invitations et rappels d’objectifs apparaîtront ici.
          </EtatVide>
        ) : (
          <ul className="cascade flex flex-col">
            {liste.map((notification) => (
              <LigneNotification key={notification.id} notification={notification} />
            ))}
          </ul>
        )}
        {notifications.hasNextPage && (
          <Bouton
            variante="secondaire"
            className="self-start"
            onClick={() => void notifications.fetchNextPage()}
            enCours={notifications.isFetchingNextPage}
          >
            Plus anciennes
          </Bouton>
        )}
      </div>
    </>
  )
}

function LigneNotification({ notification }: { notification: NotificationLectio }) {
  const { texte, lien, icone: Icone } = decrire(notification)
  const lire = useLireNotification()
  const suppression = useSupprimerNotification()
  const invitations = useInvitationsRecues()
  const navigate = useNavigate()
  const invitation =
    notification.type === 'invitation'
      ? invitations.data?.find((i) => i.id === notification.donnees.invitation_id)
      : undefined

  const ouvrir = () => {
    if (!notification.lue) lire.mutate(notification.id)
    if (lien) void navigate(lien)
  }

  return (
    <li
      className={clsx(
        'flex items-start gap-4 border-b border-ligne py-4',
        !notification.lue && '-mx-3 bg-fond-doux px-3',
      )}
    >
      <Icone
        aria-hidden="true"
        className={clsx(
          'mt-0.5 size-5 shrink-0',
          notification.lue ? 'text-encre-douce' : 'text-accent',
        )}
        strokeWidth={1.6}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        {lien ? (
          <button type="button" onClick={ouvrir} className="text-left hover:underline">
            <TexteNotification notification={notification} texte={texte} />
          </button>
        ) : (
          <TexteNotification notification={notification} texte={texte} />
        )}
        {invitation && <ReponseInvitation invitation={invitation} />}
        {notification.type === 'invitation' && !invitation && invitations.isSuccess && (
          <p className="text-[13px] text-encre-douce">Invitation acceptée, déclinée ou expirée.</p>
        )}
        {suppression.isError && <Alerte ton="erreur">{suppression.error.message}</Alerte>}
      </div>
      <div className="flex shrink-0 items-center">
        {!notification.lue && !lien && (
          <button
            type="button"
            aria-label="Marquer comme lue"
            title="Marquer comme lue"
            disabled={lire.isPending}
            onClick={() => lire.mutate(notification.id)}
            className="flex size-9 items-center justify-center text-encre-douce hover:text-encre"
          >
            <CheckCheck aria-hidden="true" className="size-4" />
          </button>
        )}
        <button
          type="button"
          aria-label="Supprimer la notification"
          title="Supprimer"
          disabled={suppression.isPending}
          onClick={() => suppression.mutate(notification.id)}
          className="flex size-9 items-center justify-center text-encre-douce hover:text-encre"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </li>
  )
}

function TexteNotification({
  notification,
  texte,
}: {
  notification: NotificationLectio
  texte: string
}) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className={clsx(!notification.lue && 'font-semibold')}>
        {!notification.lue && <span className="sr-only">Non lue : </span>}
        {texte}
      </span>
      <time dateTime={notification.cree_le} className="text-[13px] font-normal text-encre-douce">
        {ilYA(notification.cree_le)}
      </time>
    </span>
  )
}
