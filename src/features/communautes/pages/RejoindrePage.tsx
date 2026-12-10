import { Globe, KeyRound, Lock } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { CLASSES_LIBELLE, CLASSES_SAISIE } from '@/components/ui/Champ'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { Os, ZoneSquelette } from '@/components/ui/Squelette'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { pluriel } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import { useApercuInvitation, useRejoindre } from '../api'
import { CLE_INVITATION, codeComplet, formaterCode } from '../codeInvitation'
import { libelleVisibilite } from '../roles'

/**
 * Rejoindre une communauté avec un lien (« /rejoindre#CODE ») ou un code.
 * Le code reste après le « # » : il n'est jamais envoyé au serveur dans
 * l'adresse, seulement dans le corps des requêtes d'aperçu et d'adhésion.
 */
export function RejoindrePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const utilisateur = useUtilisateurConnecte()
  const id = useId()
  const [code, setCode] = useState(() =>
    formaterCode(
      decodeURIComponent(location.hash.slice(1)) || sessionStorage.getItem(CLE_INVITATION) || '',
    ),
  )
  const apercu = useApercuInvitation(code)
  const adhesion = useRejoindre()

  // Le code lu, on l'efface de l'adresse et de la session.
  useEffect(() => {
    sessionStorage.removeItem(CLE_INVITATION)
    if (location.hash) void navigate({ hash: '' }, { replace: true })
  }, [location.hash, navigate])

  const rejoindre = (evenement?: FormEvent) => {
    evenement?.preventDefault()
    if (!apercu.data || apercu.data.est_membre) return
    adhesion.mutate(code, { onSuccess: ({ slug }) => void navigate(`/communautes/${slug}`) })
  }

  const erreurApercu =
    apercu.error instanceof ErreurApi && apercu.error.statut === 404
      ? 'Ce lien d’invitation n’est pas valide ou a expiré. Demandez-en un nouveau à un membre de la communauté.'
      : apercu.error?.message

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <EnTetePage
        titre="Rejoindre une communauté"
        sousTitre="Avec le lien ou le code qu’un membre vous a transmis."
      />

      <form onSubmit={rejoindre} noValidate className="flex flex-col gap-2">
        <label htmlFor={id} className={CLASSES_LIBELLE}>
          Code d’invitation
        </label>
        <div className="relative">
          <KeyRound
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-encre-douce"
          />
          <input
            id={id}
            value={code}
            onChange={(evenement) => {
              adhesion.reset()
              setCode(formaterCode(evenement.target.value))
            }}
            placeholder="K7QM-2XRD-H9WB"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            aria-describedby={`${id}-aide`}
            className={`${CLASSES_SAISIE} pl-11 font-mono text-lg tracking-[0.12em]`}
          />
        </div>
        <p id={`${id}-aide`} className="text-[13px] text-encre-douce">
          12 caractères, avec ou sans tirets. Un lien d’invitation remplit ce champ tout seul.
        </p>
      </form>

      {codeComplet(code) &&
        (apercu.isPending ? (
          <ZoneSquelette libelle="Recherche de la communauté…">
            <span className="flex flex-col gap-3.5 border-t-2 border-ligne pt-5">
              <Os className="h-8 w-3/5" />
              <Os className="h-4 w-4/5" />
              <Os className="h-12 w-52" />
            </span>
          </ZoneSquelette>
        ) : apercu.isError ? (
          <Alerte ton="erreur" titre="Invitation introuvable">
            {erreurApercu}
          </Alerte>
        ) : (
          <Carte titre="Vous êtes invité à rejoindre" className="apparition">
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="titre-display text-[32px]">{apercu.data.nom}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-encre-douce">
                  {apercu.data.visibilite === 'privee' ? (
                    <Lock aria-hidden="true" className="size-3.5" />
                  ) : (
                    <Globe aria-hidden="true" className="size-3.5" />
                  )}
                  {libelleVisibilite(apercu.data.visibilite)} ·{' '}
                  {pluriel(apercu.data.nombre_membres, 'membre')}
                </p>
              </div>
              {apercu.data.description && (
                <p className="whitespace-pre-line">{apercu.data.description}</p>
              )}
              {adhesion.isError && <Alerte ton="erreur">{adhesion.error.message}</Alerte>}
              {!utilisateur.email_verifie && (
                <Alerte ton="erreur" titre="Adresse e-mail à confirmer">
                  Confirmez votre adresse e-mail pour rejoindre une communauté.
                </Alerte>
              )}
              <div>
                {apercu.data.est_membre ? (
                  <BoutonLien to={`/communautes/${apercu.data.slug}`}>
                    Vous en êtes membre · Ouvrir
                  </BoutonLien>
                ) : (
                  <Bouton
                    enCours={adhesion.isPending}
                    disabled={!utilisateur.email_verifie}
                    onClick={() => rejoindre()}
                  >
                    Rejoindre {apercu.data.nom}
                  </Bouton>
                )}
              </div>
            </div>
          </Carte>
        ))}
    </div>
  )
}
