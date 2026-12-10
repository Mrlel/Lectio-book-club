import { Check, Copy, Link2, Plus, TicketX } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Badge } from '@/components/ui/Badge'
import type { TonBadge } from '@/components/ui/Badge'
import { Bouton } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { CaseACocher, ChampTexte, ListeDeroulante } from '@/components/ui/Champ'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { SqueletteListe } from '@/components/ui/Squelette'
import { dateLongue, pluriel } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import type { EtatInvitation, Invitation, InvitationCreee } from '@/types/api'
import {
  useCreerInvitation,
  useInviterLecteur,
  useInvitations,
  useRevoquerInvitation,
} from '../api'
import { useCommunauteCourante } from '../contexte'

const ETATS: Record<EtatInvitation, { libelle: string; ton: TonBadge }> = {
  active: { libelle: 'Active', ton: 'accent' },
  expiree: { libelle: 'Expirée', ton: 'neutre' },
  epuisee: { libelle: 'Épuisée', ton: 'neutre' },
  revoquee: { libelle: 'Révoquée', ton: 'vide' },
}

const DUREES = [
  { valeur: '1', libelle: '24 heures' },
  { valeur: '7', libelle: '7 jours' },
  { valeur: '30', libelle: '30 jours' },
  { valeur: '90', libelle: '90 jours' },
  { valeur: '', libelle: 'Sans date limite' },
]

const UTILISATIONS = [
  { valeur: '1', libelle: 'Une seule personne' },
  { valeur: '5', libelle: '5 personnes' },
  { valeur: '10', libelle: '10 personnes' },
  { valeur: '25', libelle: '25 personnes' },
  { valeur: '100', libelle: '100 personnes' },
  { valeur: '', libelle: 'Sans limite' },
]

/** « Gestion des invitations » : liens et codes pour rejoindre la communauté. */
export function InvitationsPage() {
  const communaute = useCommunauteCourante()
  const [toutes, setToutes] = useState(false)
  const [creee, setCreee] = useState<InvitationCreee | null>(null)
  const [aRevoquer, setARevoquer] = useState<Invitation | null>(null)
  const invitations = useInvitations(communaute.slug, toutes)

  if (!communaute.peut_inviter) {
    return (
      <EtatVide icone={TicketX} titre="Invitations réservées">
        Seuls les membres autorisés peuvent inviter dans cette communauté.
      </EtatVide>
    )
  }

  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-8">
        <InviterLecteur />
        <NouvelleInvitation onCreee={setCreee} />
        {creee && <InvitationAPartager invitation={creee} onFermer={() => setCreee(null)} />}
      </div>

      <Carte
        titre="Invitations"
        aparte={invitations.data ? pluriel(invitations.data.length, 'invitation') : undefined}
      >
        <div className="flex flex-col gap-5">
          <CaseACocher
            libelle="Afficher aussi les invitations expirées, épuisées ou révoquées"
            checked={toutes}
            onChange={(evenement) => setToutes(evenement.target.checked)}
          />
          {invitations.isPending ? (
            <SqueletteListe nombre={3} libelle="Chargement des invitations…" />
          ) : invitations.isError ? (
            <ErreurChargement
              message={invitations.error.message}
              onReessayer={() => void invitations.refetch()}
            />
          ) : invitations.data.length === 0 ? (
            <p className="text-encre-douce">
              Aucune invitation {toutes ? '' : 'active '}pour le moment : créez-en une pour inviter
              des lecteurs.
            </p>
          ) : (
            <ul className="cascade">
              {invitations.data.map((invitation) => (
                <LigneInvitation
                  key={invitation.id}
                  invitation={invitation}
                  onRevoquer={() => setARevoquer(invitation)}
                />
              ))}
            </ul>
          )}
        </div>
      </Carte>

      <ModaleRevocation invitation={aRevoquer} onFermer={() => setARevoquer(null)} />
    </div>
  )
}

function NouvelleInvitation({ onCreee }: { onCreee: (invitation: InvitationCreee) => void }) {
  const communaute = useCommunauteCourante()
  const creation = useCreerInvitation(communaute.slug)
  const [libelle, setLibelle] = useState('')
  const [duree, setDuree] = useState('7')
  const [utilisations, setUtilisations] = useState('')

  const envoyer = (evenement: FormEvent) => {
    evenement.preventDefault()
    creation.mutate(
      {
        libelle: libelle.trim() || null,
        duree_jours: duree ? Number(duree) : null,
        utilisations_max: utilisations ? Number(utilisations) : null,
      },
      {
        onSuccess: (invitation) => {
          setLibelle('')
          onCreee(invitation)
        },
      },
    )
  }

  return (
    <Carte titre="Nouvelle invitation">
      <form onSubmit={envoyer} noValidate className="flex flex-col gap-5">
        <ChampTexte
          libelle="Nom de l’invitation"
          facultatif
          aide="Pour vous y retrouver, par exemple « Club du jeudi »."
          maxLength={80}
          value={libelle}
          onChange={(evenement) => setLibelle(evenement.target.value)}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <ListeDeroulante
            libelle="Valable"
            value={duree}
            onChange={(evenement) => setDuree(evenement.target.value)}
          >
            {DUREES.map(({ valeur, libelle: texte }) => (
              <option key={texte} value={valeur}>
                {texte}
              </option>
            ))}
          </ListeDeroulante>
          <ListeDeroulante
            libelle="Pour"
            value={utilisations}
            onChange={(evenement) => setUtilisations(evenement.target.value)}
          >
            {UTILISATIONS.map(({ valeur, libelle: texte }) => (
              <option key={texte} value={valeur}>
                {texte}
              </option>
            ))}
          </ListeDeroulante>
        </div>
        {creation.isError && <Alerte ton="erreur">{creation.error.message}</Alerte>}
        <div>
          <Bouton
            type="submit"
            enCours={creation.isPending}
            icone={<Plus aria-hidden="true" className="size-4.5" />}
          >
            Créer le lien d’invitation
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}

/** Code et lien, montrés une seule fois, avec boutons de copie. */
function InvitationAPartager({
  invitation,
  onFermer,
}: {
  invitation: InvitationCreee
  onFermer: () => void
}) {
  const [copie, setCopie] = useState<'lien' | 'code' | null>(null)

  const copier = (quoi: 'lien' | 'code') => {
    void navigator.clipboard
      ?.writeText(quoi === 'lien' ? invitation.lien : invitation.code)
      .then(() => {
        setCopie(quoi)
        setTimeout(() => setCopie(null), 2000)
      })
  }

  return (
    <section
      aria-labelledby="invitation-creee"
      className="apparition flex flex-col gap-4 bg-encre p-6 text-white"
    >
      <h3 id="invitation-creee" className="etiquette text-[#B9B9B5]">
        Invitation prête à partager
      </h3>
      <p className="font-mono text-[28px] tracking-[0.12em] break-all sm:text-[32px]">
        {invitation.code}
      </p>
      <p className="text-[13px] break-all text-[#B9B9B5]">{invitation.lien}</p>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => copier('lien')}
          className="inline-flex min-h-11 items-center gap-2 bg-white px-4 font-medium text-encre hover:bg-surligneur"
        >
          {copie === 'lien' ? (
            <Check aria-hidden="true" className="size-4.5" />
          ) : (
            <Link2 aria-hidden="true" className="size-4.5" />
          )}
          Copier le lien
        </button>
        <button
          type="button"
          onClick={() => copier('code')}
          className="inline-flex min-h-11 items-center gap-2 border border-white/60 px-4 font-medium text-white hover:border-white"
        >
          {copie === 'code' ? (
            <Check aria-hidden="true" className="size-4.5" />
          ) : (
            <Copy aria-hidden="true" className="size-4.5" />
          )}
          Copier le code
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {copie ? `${copie === 'lien' ? 'Lien' : 'Code'} copié.` : ''}
      </p>
      <p className="text-[13px] text-[#E8E8E4]">
        Copiez-le maintenant : par sécurité, le code complet ne sera plus affiché. Toute personne
        qui le reçoit peut rejoindre la communauté tant qu’il est valable.
      </p>
      <button
        type="button"
        onClick={onFermer}
        className="self-start text-[13px] text-white underline hover:text-surligneur"
      >
        J’ai copié l’invitation
      </button>
    </section>
  )
}

function LigneInvitation({
  invitation,
  onRevoquer,
}: {
  invitation: Invitation
  onRevoquer: () => void
}) {
  const etat = ETATS[invitation.etat]
  const titre = invitation.destinataire
    ? `Invitation de ${invitation.destinataire.nom} (@${invitation.destinataire.pseudo})`
    : (invitation.libelle ?? `Invitation …${invitation.code_fin}`)
  const usage = invitation.utilisations_max
    ? `${invitation.nombre_utilisations} / ${invitation.utilisations_max} utilisations`
    : pluriel(invitation.nombre_utilisations, 'utilisation')

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-ligne py-4 first:pt-0">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2.5 font-semibold">
          {titre}
          <Badge ton={etat.ton}>{etat.libelle}</Badge>
        </p>
        <p className="mt-1 text-[13px] text-encre-douce">
          {invitation.destinataire ? (
            invitation.nombre_utilisations > 0 ? (
              'Acceptée'
            ) : (
              'En attente de réponse'
            )
          ) : (
            <>
              Code …<span className="font-mono">{invitation.code_fin}</span> · {usage}
            </>
          )}{' '}
          ·{' '}
          {invitation.expire_le
            ? `jusqu’au ${dateLongue(invitation.expire_le)}`
            : 'sans date limite'}
        </p>
        <p className="text-[13px] text-encre-douce">
          Créée le {dateLongue(invitation.cree_le)}
          {invitation.auteur?.nom && ` par ${invitation.auteur.nom}`}
        </p>
      </div>
      {invitation.etat === 'active' && (
        <Bouton
          variante="fantome"
          onClick={onRevoquer}
          className="min-h-10 px-3 text-sm"
          aria-label={`Révoquer ${titre}`}
        >
          Révoquer
        </Bouton>
      )}
    </li>
  )
}

function ModaleRevocation({
  invitation,
  onFermer,
}: {
  invitation: Invitation | null
  onFermer: () => void
}) {
  const communaute = useCommunauteCourante()
  const revocation = useRevoquerInvitation(communaute.slug)

  return (
    <Modale
      ouverte={invitation !== null}
      onFermer={onFermer}
      titre="Révoquer cette invitation ?"
      description="Son lien et son code cesseront aussitôt de fonctionner. Les personnes déjà entrées restent membres."
      actions={
        <>
          <Bouton variante="secondaire" onClick={onFermer}>
            Annuler
          </Bouton>
          <Bouton
            variante="danger"
            enCours={revocation.isPending}
            onClick={() => invitation && revocation.mutate(invitation.id, { onSuccess: onFermer })}
          >
            Révoquer
          </Bouton>
        </>
      }
    >
      {revocation.isError && <Alerte ton="erreur">{revocation.error.message}</Alerte>}
    </Modale>
  )
}

/** Inviter un lecteur de Lectorum par son pseudo : il est prévenu par une notification. */
function InviterLecteur() {
  const communaute = useCommunauteCourante()
  const invitation = useInviterLecteur(communaute.slug)
  const [pseudo, setPseudo] = useState('')
  const erreur =
    invitation.error instanceof ErreurApi ? invitation.error.erreurs.pseudo?.[0] : undefined

  const inviter = (evenement: FormEvent) => {
    evenement.preventDefault()
    invitation.mutate(pseudo.trim(), { onSuccess: () => setPseudo('') })
  }

  return (
    <Carte titre="Inviter un lecteur">
      <form onSubmit={inviter} noValidate className="flex flex-col gap-4">
        <ChampTexte
          libelle="Son pseudo"
          aide="Il recevra une notification pour accepter ou décliner (valable 30 jours)."
          autoComplete="off"
          maxLength={41}
          placeholder="@pseudo"
          value={pseudo}
          erreur={erreur}
          onChange={(evenement) => {
            setPseudo(evenement.target.value)
            if (invitation.isSuccess || invitation.isError) invitation.reset()
          }}
        />
        {invitation.isError && !erreur && <Alerte ton="erreur">{invitation.error.message}</Alerte>}
        {invitation.isSuccess && (
          <Alerte ton="succes">
            Invitation envoyée à {invitation.data.destinataire?.nom ?? 'ce lecteur'}.
          </Alerte>
        )}
        <div>
          <Bouton type="submit" enCours={invitation.isPending} disabled={pseudo.trim() === ''}>
            Inviter
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}
