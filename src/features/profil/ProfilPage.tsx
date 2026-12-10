import { zodResolver } from '@hookform/resolvers/zod'
import { LogOut, Monitor } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Badge } from '@/components/ui/Badge'
import { Bouton } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { ChoixImage, TAILLE_MAX_IMAGE_MO } from '@/components/ui/ChoixImage'
import { ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { SqueletteListe } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { Modale } from '@/components/ui/Modale'
import {
  AIDE_MOT_DE_PASSE,
  avecConfirmation,
  email,
  nom,
  nouveauMotDePasse,
  pseudo,
} from '@/features/auth/schemas'
import { useDeconnexion, useUtilisateurConnecte } from '@/features/auth/session'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { ErreurApi } from '@/lib/http'
import { decrireNavigateur, ilYA } from '@/lib/format'
import type { Utilisateur } from '@/types/api'
import {
  useChangerMotDePasse,
  useChangerPhoto,
  useFermerAutresSessions,
  useFermerSession,
  useModifierProfil,
  useSessions,
} from './api'

export function ProfilPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <EnTetePage titre="Profil et paramètres" />
      <SectionPhoto />
      <SectionProfil />
      <SectionMotDePasse />
      <SectionSessions />
      <SectionDeconnexion />
    </div>
  )
}

/** Photo de profil facultative : sinon, les initiales s'affichent. */
function SectionPhoto() {
  const utilisateur = useUtilisateurConnecte()
  const changement = useChangerPhoto()
  const erreur = changement.error
  const erreurServeur =
    erreur instanceof ErreurApi
      ? (erreur.erreurs.photo?.[0] ?? erreur.message)
      : (erreur?.message ?? null)

  return (
    <Carte titre="Photo de profil" aparte="Facultative">
      <ChoixImage
        nom={utilisateur.nom}
        image={utilisateur.photo_url}
        mot="photo"
        libelleChamp="Choisir une photo de profil"
        aide={`Visible des membres de vos communautés, à côté de vos publications. Sans photo, vos initiales s’affichent. JPEG, PNG ou WebP, ${TAILLE_MAX_IMAGE_MO} Mo au maximum ; elle est recadrée au carré.`}
        envoi={changement.isPending && changement.variables !== null}
        retrait={changement.isPending && changement.variables === null}
        erreurServeur={erreurServeur}
        onEnvoyer={(fichier) => changement.mutate(fichier)}
        onRetirer={() => changement.mutate(null)}
      />
    </Carte>
  )
}

const schemaProfil = z.object({
  nom,
  pseudo,
  email,
  biographie: z.string().max(500, '500 caractères au maximum.'),
  langue: z.enum(['fr', 'en']),
  fuseau_horaire: z.string().min(1, 'Choisissez un fuseau horaire.'),
})
type ValeursProfil = z.infer<typeof schemaProfil>

const versFormulaire = (u: Utilisateur): ValeursProfil => ({
  nom: u.nom,
  pseudo: u.pseudo,
  email: u.email,
  biographie: u.biographie ?? '',
  langue: u.langue,
  fuseau_horaire: u.fuseau_horaire,
})

function SectionProfil() {
  const utilisateur = useUtilisateurConnecte()
  const modification = useModifierProfil()
  const [message, setMessage] = useState<string | null>(null)
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const fuseaux = useMemo(() => {
    const liste = Intl.supportedValuesOf('timeZone')

    return liste.includes(utilisateur.fuseau_horaire)
      ? liste
      : [utilisateur.fuseau_horaire, ...liste]
  }, [utilisateur.fuseau_horaire])

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<ValeursProfil>({
    resolver: zodResolver(schemaProfil),
    defaultValues: versFormulaire(utilisateur),
  })

  const soumettre = handleSubmit(async ({ biographie, ...valeurs }) => {
    setErreurGenerale(null)
    setMessage(null)
    const emailModifie = Boolean(dirtyFields.email)
    try {
      const misAJour = await modification.mutateAsync({
        ...valeurs,
        biographie: biographie.trim() || null,
      })
      reset(versFormulaire(misAJour))
      setMessage(
        emailModifie
          ? `Profil enregistré. Confirmez votre nouvelle adresse grâce au lien envoyé à ${misAJour.email}.`
          : 'Profil enregistré.',
      )
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'nom',
          'pseudo',
          'email',
          'biographie',
          'langue',
          'fuseau_horaire',
        ]),
      )
    }
  })

  return (
    <Carte titre="Profil">
      <form onSubmit={soumettre} noValidate className="flex flex-col gap-5">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
        {message && <Alerte ton="succes">{message}</Alerte>}
        <div className="grid gap-5 sm:grid-cols-2">
          <ChampTexte
            libelle="Nom complet"
            autoComplete="name"
            erreur={errors.nom?.message}
            {...register('nom')}
          />
          <ChampTexte
            libelle="Pseudo"
            autoComplete="username"
            erreur={errors.pseudo?.message}
            {...register('pseudo')}
          />
        </div>
        <ChampTexte
          libelle="Adresse e-mail"
          type="email"
          autoComplete="email"
          aide="En cas de changement, la nouvelle adresse devra être confirmée."
          erreur={errors.email?.message}
          {...register('email')}
        />
        <ZoneTexte
          libelle="Biographie"
          facultatif
          rows={3}
          aide="Quelques mots sur vos lectures, visibles par les membres de vos communautés."
          erreur={errors.biographie?.message}
          {...register('biographie')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <ListeDeroulante libelle="Langue" erreur={errors.langue?.message} {...register('langue')}>
            <option value="fr">Français</option>
            <option value="en">English</option>
          </ListeDeroulante>
          <ListeDeroulante
            libelle="Fuseau horaire"
            erreur={errors.fuseau_horaire?.message}
            {...register('fuseau_horaire')}
          >
            {fuseaux.map((fuseau) => (
              <option key={fuseau} value={fuseau}>
                {fuseau.replaceAll('_', ' ')}
              </option>
            ))}
          </ListeDeroulante>
        </div>
        <div className="flex justify-end">
          <Bouton type="submit" enCours={modification.isPending} disabled={!isDirty}>
            Enregistrer le profil
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}

const schemaMotDePasse = avecConfirmation(
  z.object({
    current_password: z.string().min(1, 'Indiquez votre mot de passe actuel.'),
    password: nouveauMotDePasse,
    password_confirmation: z.string(),
  }),
)
type ValeursMotDePasse = z.infer<typeof schemaMotDePasse>

function SectionMotDePasse() {
  const changement = useChangerMotDePasse()
  const [termine, setTermine] = useState(false)
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ValeursMotDePasse>({
    resolver: zodResolver(schemaMotDePasse),
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  })

  const soumettre = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    setTermine(false)
    try {
      await changement.mutateAsync(valeurs)
      reset()
      setTermine(true)
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'current_password',
          'password',
          'password_confirmation',
        ]),
      )
    }
  })

  return (
    <Carte titre="Mot de passe">
      <form onSubmit={soumettre} noValidate className="flex flex-col gap-5">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
        {termine && (
          <Alerte ton="succes">Mot de passe modifié. Vos autres sessions ont été fermées.</Alerte>
        )}
        <ChampTexte
          libelle="Mot de passe actuel"
          type="password"
          autoComplete="current-password"
          erreur={errors.current_password?.message}
          {...register('current_password')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <ChampTexte
            libelle="Nouveau mot de passe"
            type="password"
            autoComplete="new-password"
            aide={AIDE_MOT_DE_PASSE}
            erreur={errors.password?.message}
            {...register('password')}
          />
          <ChampTexte
            libelle="Confirmation"
            type="password"
            autoComplete="new-password"
            erreur={errors.password_confirmation?.message}
            {...register('password_confirmation')}
          />
        </div>
        <div className="flex justify-end">
          <Bouton type="submit" enCours={changement.isPending}>
            Changer le mot de passe
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}

function SectionSessions() {
  const { data: sessions, isPending, isError, error, refetch } = useSessions()
  const fermeture = useFermerSession()
  const [modaleOuverte, setModaleOuverte] = useState(false)
  const autres = sessions?.filter((session) => !session.est_courante) ?? []

  return (
    <Carte titre="Sessions ouvertes" aparte="Appareils connectés à votre compte">
      {isPending ? (
        <SqueletteListe nombre={2} />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : (
        <>
          {fermeture.isError && (
            <Alerte ton="erreur" className="mb-3">
              {fermeture.error.message}
            </Alerte>
          )}
          <ul className="flex flex-col">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center gap-3 border-t border-ligne py-3 first:border-t-0 first:pt-0"
              >
                <Monitor
                  aria-hidden="true"
                  className="size-5 shrink-0 text-encre-douce"
                  strokeWidth={1.6}
                />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {decrireNavigateur(session.navigateur)}
                    {session.est_courante && <Badge ton="accent">Cet appareil</Badge>}
                  </p>
                  <p className="text-[13px] text-encre-douce">
                    {session.adresse_ip ?? 'Adresse inconnue'} · active{' '}
                    {ilYA(session.derniere_activite)}
                  </p>
                </div>
                {!session.est_courante && (
                  <Bouton
                    variante="secondaire"
                    className="min-h-10 px-4 text-sm"
                    enCours={fermeture.isPending && fermeture.variables === session.id}
                    onClick={() => fermeture.mutate(session.id)}
                  >
                    Fermer
                  </Bouton>
                )}
              </li>
            ))}
          </ul>
          {autres.length > 0 && (
            <Bouton variante="secondaire" className="mt-4" onClick={() => setModaleOuverte(true)}>
              Fermer toutes les autres sessions
            </Bouton>
          )}
        </>
      )}
      <ModaleAutresSessions ouverte={modaleOuverte} onFermer={() => setModaleOuverte(false)} />
    </Carte>
  )
}

function ModaleAutresSessions({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const fermeture = useFermerAutresSessions()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<{ password: string }>({
    resolver: zodResolver(
      z.object({ password: z.string().min(1, 'Confirmez avec votre mot de passe.') }),
    ),
    defaultValues: { password: '' },
  })

  const fermer = () => {
    reset()
    setErreurGenerale(null)
    onFermer()
  }

  const soumettre = handleSubmit(async ({ password }) => {
    setErreurGenerale(null)
    try {
      await fermeture.mutateAsync(password)
      fermer()
    } catch (erreur) {
      setErreurGenerale(appliquerErreursServeur(erreur, setError, ['password']))
    }
  })

  return (
    <Modale
      ouverte={ouverte}
      onFermer={fermer}
      titre="Fermer les autres sessions"
      description="Tous vos autres appareils seront déconnectés. Celui-ci reste connecté."
    >
      <form onSubmit={soumettre} noValidate className="flex flex-col gap-4">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
        <ChampTexte
          libelle="Votre mot de passe"
          type="password"
          autoComplete="current-password"
          erreur={errors.password?.message}
          {...register('password')}
        />
        <div className="flex flex-wrap justify-end gap-2.5">
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton type="submit" enCours={fermeture.isPending}>
            Fermer les sessions
          </Bouton>
        </div>
      </form>
    </Modale>
  )
}

function SectionDeconnexion() {
  const deconnexion = useDeconnexion()
  const navigate = useNavigate()

  return (
    <Carte titre="Déconnexion">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-encre-douce">Fermer la session sur cet appareil.</p>
        <Bouton
          variante="secondaire"
          icone={<LogOut aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
          enCours={deconnexion.isPending}
          onClick={() =>
            deconnexion.mutate(undefined, {
              onSettled: () => navigate('/connexion', { replace: true }),
            })
          }
        >
          Se déconnecter
        </Bouton>
      </div>
    </Carte>
  )
}
