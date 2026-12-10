import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte } from '@/components/ui/Champ'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { demanderReinitialisation } from '../api'
import { email } from '../schemas'

const schema = z.object({ email })
type Valeurs = z.infer<typeof schema>

export function MotDePasseOubliePage() {
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: { email: '' } })

  const soumettre = handleSubmit(async ({ email: adresse }) => {
    setErreurGenerale(null)
    try {
      setConfirmation(await demanderReinitialisation(adresse))
    } catch (erreur) {
      setErreurGenerale(appliquerErreursServeur(erreur, setError, ['email']))
    }
  })

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="titre-display text-[44px] leading-[1.02] tracking-[-0.045em]">
          Mot de passe oublié
        </h1>
        <p className="mt-1.5 text-encre-douce">
          Indiquez l’adresse de votre compte : nous vous enverrons un lien pour choisir un nouveau
          mot de passe.
        </p>
      </div>

      {confirmation && <Alerte ton="succes">{confirmation}</Alerte>}
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

      <ChampTexte
        libelle="Adresse e-mail"
        type="email"
        autoComplete="email"
        placeholder="vous@exemple.com"
        erreur={errors.email?.message}
        {...register('email')}
      />

      <Bouton type="submit" enCours={isSubmitting}>
        Envoyer le lien
      </Bouton>

      <p className="m-0 text-center">
        <Link to="/connexion">Retour à la connexion</Link>
      </p>
    </form>
  )
}
