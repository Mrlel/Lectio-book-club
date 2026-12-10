import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { CaseACocher, ChampTexte } from '@/components/ui/Champ'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { seConnecter } from '../api'
import { email } from '../schemas'
import { useRafraichirUtilisateur } from '../session'

const schema = z.object({
  email,
  password: z.string().min(1, 'Indiquez votre mot de passe.'),
  remember: z.boolean(),
})

type Valeurs = z.infer<typeof schema>

export function ConnexionPage() {
  const [parametres] = useSearchParams()
  const rafraichir = useRafraichirUtilisateur()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', remember: false },
  })

  const soumettre = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await seConnecter(valeurs)
      // La garde « visiteurs » redirige alors vers la page demandée (paramètre « retour »).
      await rafraichir()
    } catch (erreur) {
      setErreurGenerale(appliquerErreursServeur(erreur, setError, ['email', 'password']))
    }
  })

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-6.5">
      <p className="etiquette text-encre-douce">Connexion</p>
      <h1 className="titre-display text-[44px] leading-[1.02] tracking-[-0.045em]">
        Heureux de
        <br />
        vous revoir.
      </h1>

      {parametres.has('retour') && !erreurGenerale && (
        <Alerte>Connectez-vous pour continuer.</Alerte>
      )}
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

      <ChampTexte
        libelle="Adresse e-mail"
        type="email"
        autoComplete="email"
        placeholder="vous@exemple.com"
        erreur={errors.email?.message}
        {...register('email')}
      />
      <ChampTexte
        libelle="Mot de passe"
        type="password"
        autoComplete="current-password"
        placeholder="Votre mot de passe"
        erreur={errors.password?.message}
        {...register('password')}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CaseACocher libelle="Rester connecté" {...register('remember')} />
        <Link to="/mot-de-passe-oublie" className="border-b border-encre font-medium">
          Mot de passe oublié ?
        </Link>
      </div>

      <Bouton type="submit" enCours={isSubmitting}>
        Se connecter
      </Bouton>

      <p className="m-0 flex flex-wrap justify-between gap-2 border-t border-ligne pt-5 text-encre-douce">
        Pas encore de compte ?
        <Link to="/inscription" className="border-b border-encre font-semibold">
          Inscription gratuite
        </Link>
      </p>
    </form>
  )
}
