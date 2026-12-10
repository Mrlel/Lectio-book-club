import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { appliquerErreursServeur } from '@/lib/formulaires'
import { useCreerCommunaute } from '../api'
import { ChoixVisibilite } from '../components/ChoixVisibilite'
import { schemaCommunaute } from '../schemas'

const schema = schemaCommunaute.extend({ mode_adhesion: z.enum(['sur_invitation', 'sur_demande']) })
type Valeurs = z.infer<typeof schema>

export function CreerCommunautePage() {
  const utilisateur = useUtilisateurConnecte()
  const navigate = useNavigate()
  const creation = useCreerCommunaute()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: {
      nom: '',
      description: '',
      visibilite: 'privee',
      mode_adhesion: 'sur_invitation',
    },
  })

  const soumettre = handleSubmit(async ({ description, ...valeurs }) => {
    setErreurGenerale(null)
    try {
      const communaute = await creation.mutateAsync({
        ...valeurs,
        description: description || null,
      })
      navigate(`/communautes/${communaute.slug}`)
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'nom',
          'description',
          'visibilite',
          'mode_adhesion',
        ]),
      )
    }
  })

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <EnTetePage
        titre="Nouvelle communauté"
        sousTitre="Vous en serez le propriétaire et pourrez inviter vos proches."
      />

      {!utilisateur.email_verifie && (
        <Alerte ton="erreur" titre="Adresse e-mail à confirmer">
          Confirmez d’abord votre adresse e-mail : la création d’une communauté en dépend.
        </Alerte>
      )}

      <Carte>
        <form onSubmit={soumettre} noValidate className="flex flex-col gap-5">
          {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

          <ChampTexte
            libelle="Nom"
            placeholder="Club littéraire du jeudi"
            erreur={errors.nom?.message}
            {...register('nom')}
          />
          <ZoneTexte
            libelle="Description"
            facultatif
            placeholder="Ce que vous lisez, à quel rythme, dans quel esprit…"
            erreur={errors.description?.message}
            {...register('description')}
          />
          <ChoixVisibilite
            enregistrement={register('visibilite')}
            erreur={errors.visibilite?.message}
          />
          <ListeDeroulante
            libelle="Adhésion"
            aide="Vous pourrez la modifier à tout moment dans les paramètres."
            erreur={errors.mode_adhesion?.message}
            {...register('mode_adhesion')}
          >
            <option value="sur_invitation">Sur invitation uniquement</option>
            <option value="sur_demande">Sur demande, validée par un responsable</option>
          </ListeDeroulante>

          <div className="flex flex-wrap justify-end gap-2.5">
            <BoutonLien to="/communautes" variante="secondaire">
              Annuler
            </BoutonLien>
            <Bouton
              type="submit"
              enCours={creation.isPending}
              disabled={!utilisateur.email_verifie}
            >
              Créer la communauté
            </Bouton>
          </div>
        </form>
      </Carte>
    </div>
  )
}
