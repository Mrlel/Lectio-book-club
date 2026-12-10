import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { ChampTexte } from '@/components/ui/Champ'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { reinitialiserMotDePasse } from '../api'
import { AIDE_MOT_DE_PASSE, avecConfirmation, nouveauMotDePasse } from '../schemas'

const schema = avecConfirmation(
  z.object({ password: nouveauMotDePasse, password_confirmation: z.string() }),
)
type Valeurs = z.infer<typeof schema>

export function ReinitialisationPage() {
  const [parametres] = useSearchParams()
  const jeton = parametres.get('token') ?? ''
  const adresse = parametres.get('email') ?? ''
  const [termine, setTermine] = useState(false)
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', password_confirmation: '' },
  })

  if (!jeton || !adresse) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="titre-display text-[44px] leading-[1.02] tracking-[-0.045em]">
          Lien incomplet
        </h1>
        <Alerte ton="erreur">
          Ce lien de réinitialisation est incomplet. Utilisez le lien reçu par e-mail, ou
          demandez-en un nouveau.
        </Alerte>
        <BoutonLien to="/mot-de-passe-oublie">Demander un nouveau lien</BoutonLien>
      </div>
    )
  }

  if (termine) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="titre-display text-[44px] leading-[1.02] tracking-[-0.045em]">
          Mot de passe modifié
        </h1>
        <Alerte ton="succes">
          Votre nouveau mot de passe est enregistré. Par sécurité, toutes vos sessions ouvertes ont
          été fermées.
        </Alerte>
        <BoutonLien to="/connexion">Se connecter</BoutonLien>
      </div>
    )
  }

  const soumettre = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await reinitialiserMotDePasse({ token: jeton, email: adresse, ...valeurs })
      setTermine(true)
    } catch (erreur) {
      // Jeton expiré ou adresse inconnue : Fortify signale l'erreur sur « email ».
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, ['password', 'password_confirmation']),
      )
    }
  })

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="titre-display text-[44px] leading-[1.02] tracking-[-0.045em]">
          Nouveau mot de passe
        </h1>
        <p className="mt-1.5 text-encre-douce">Pour le compte {adresse}.</p>
      </div>

      {erreurGenerale && (
        <Alerte ton="erreur" action={<Link to="/mot-de-passe-oublie">Nouveau lien</Link>}>
          {erreurGenerale}
        </Alerte>
      )}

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

      <Bouton type="submit" enCours={isSubmitting}>
        Enregistrer le mot de passe
      </Bouton>
    </form>
  )
}
