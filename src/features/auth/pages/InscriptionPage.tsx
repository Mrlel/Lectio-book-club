import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte } from '@/components/ui/Champ'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { sInscrire } from '../api'
import {
  AIDE_MOT_DE_PASSE,
  avecConfirmation,
  email,
  nom,
  nouveauMotDePasse,
  pseudo,
} from '../schemas'
import { useRafraichirUtilisateur } from '../session'

const schema = avecConfirmation(
  z.object({
    nom,
    pseudo,
    email,
    password: nouveauMotDePasse,
    password_confirmation: z.string(),
  }),
)

type Valeurs = z.infer<typeof schema>

export function InscriptionPage() {
  const navigate = useNavigate()
  const rafraichir = useRafraichirUtilisateur()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: { nom: '', pseudo: '', email: '', password: '', password_confirmation: '' },
  })

  const soumettre = handleSubmit(async ({ nom: name, ...reste }) => {
    setErreurGenerale(null)
    try {
      await sInscrire({ name, ...reste })
      // La garde « visiteurs » redirige vers « retour » dès que la session existe :
      // on attend que l'URL porte « retour » avant de charger la session, sinon la
      // garde pourrait rediriger vers le tableau de bord (situation de concurrence).
      await navigate({ search: '?retour=%2Fverifier-email' }, { replace: true })
      await rafraichir()
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(
          erreur,
          setError,
          ['pseudo', 'email', 'password', 'password_confirmation'],
          {
            name: 'nom',
          },
        ),
      )
    }
  })

  return (
    <form onSubmit={soumettre} noValidate className="flex flex-col gap-6">
      <div>
        <h1 className="titre-display text-[44px] leading-[1.02] tracking-[-0.045em]">
          Ouvrir mon carnet
        </h1>
        <p className="mt-1.5 text-encre-douce">Gratuit, sans abonnement ni publicité.</p>
      </div>

      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

      <ChampTexte
        libelle="Nom complet"
        autoComplete="name"
        erreur={errors.nom?.message}
        {...register('nom')}
      />
      <ChampTexte
        libelle="Pseudo"
        autoComplete="username"
        aide="Visible par les membres de vos communautés."
        erreur={errors.pseudo?.message}
        {...register('pseudo')}
      />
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
        autoComplete="new-password"
        aide={AIDE_MOT_DE_PASSE}
        erreur={errors.password?.message}
        {...register('password')}
      />
      <ChampTexte
        libelle="Confirmation du mot de passe"
        type="password"
        autoComplete="new-password"
        erreur={errors.password_confirmation?.message}
        {...register('password_confirmation')}
      />

      <Bouton type="submit" enCours={isSubmitting}>
        Créer mon compte
      </Bouton>

      <p className="m-0 flex flex-wrap justify-between gap-2 border-t border-ligne pt-5 text-encre-douce">
        Déjà inscrit ?{' '}
        <Link to="/connexion" className="border-b border-encre font-semibold">
          Se connecter
        </Link>
      </p>
    </form>
  )
}
