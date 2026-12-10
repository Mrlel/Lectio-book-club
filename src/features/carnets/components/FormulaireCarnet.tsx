import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { useMesCommunautes } from '@/features/communautes/api'
import { appliquerErreursServeur } from '@/lib/formulaires'
import type { Carnet } from '@/types/api'
import type { DonneesCarnet } from '../api'
import { COULEUR_PAR_DEFAUT, COULEURS_CARNET } from '../couleurs'

const schema = z.object({
  titre: z
    .string()
    .trim()
    .min(1, 'Donnez un titre au carnet.')
    .max(150, '150 caractères au maximum.'),
  description: z.string().trim().max(2000, '2 000 caractères au maximum.'),
  couleur: z.string(),
  communaute_id: z.string(),
})
type Valeurs = z.infer<typeof schema>

/** Formulaire de création ou de modification d'un carnet. */
export function FormulaireCarnet({
  carnet,
  enCours,
  libelleEnvoi,
  onEnvoyer,
  onAnnuler,
}: {
  carnet?: Carnet
  enCours: boolean
  libelleEnvoi: string
  onEnvoyer: (donnees: DonneesCarnet) => Promise<unknown>
  onAnnuler: () => void
}) {
  const communautes = useMesCommunautes()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: {
      titre: carnet?.titre ?? '',
      description: carnet?.description ?? '',
      couleur: carnet?.couleur ?? COULEUR_PAR_DEFAUT,
      communaute_id: carnet?.communaute?.id ?? '',
    },
  })
  const couleur = useWatch({ control, name: 'couleur' })
  const actives = communautes.data?.filter((communaute) => communaute.statut === 'active') ?? []

  const envoyer = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await onEnvoyer({
        titre: valeurs.titre.trim(),
        description: valeurs.description.trim() || null,
        couleur: valeurs.couleur || null,
        communaute_id: valeurs.communaute_id || null,
      })
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'titre',
          'description',
          'couleur',
          'communaute_id',
        ]),
      )
    }
  })

  return (
    <form onSubmit={envoyer} noValidate className="flex flex-col gap-5">
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
      <ChampTexte
        libelle="Titre"
        placeholder="Lectures de l’été"
        erreur={errors.titre?.message}
        {...register('titre')}
      />
      <ZoneTexte
        libelle="Description"
        facultatif
        rows={3}
        erreur={errors.description?.message}
        {...register('description')}
      />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Couleur</legend>
        <div className="flex flex-wrap gap-2">
          {COULEURS_CARNET.map((option) => (
            <label
              key={option.valeur}
              className={clsx(
                'flex size-11 cursor-pointer items-center justify-center rounded-xs border-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
                couleur === option.valeur ? 'border-encre' : 'border-transparent',
              )}
            >
              <input
                type="radio"
                value={option.valeur}
                className="sr-only"
                {...register('couleur')}
              />
              <span
                aria-hidden="true"
                className="size-8 rounded-xs"
                style={{ background: option.valeur }}
              />
              <span className="sr-only">{option.nom}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <ListeDeroulante
        libelle="Partage"
        aide="Partagé, le carnet est lisible par les membres de la communauté ; vous seul le modifiez."
        erreur={errors.communaute_id?.message}
        {...register('communaute_id')}
      >
        <option value="">Privé — visible de moi seul</option>
        {actives.map((communaute) => (
          <option key={communaute.id} value={communaute.id}>
            Partagé avec {communaute.nom}
          </option>
        ))}
      </ListeDeroulante>
      <div className="flex flex-wrap justify-end gap-2.5">
        <Bouton variante="secondaire" onClick={onAnnuler}>
          Annuler
        </Bouton>
        <Bouton type="submit" enCours={enCours}>
          {libelleEnvoi}
        </Bouton>
      </div>
    </form>
  )
}
