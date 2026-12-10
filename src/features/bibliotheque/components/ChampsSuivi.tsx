import { useState } from 'react'
import { useWatch } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import { ChampTexte, ListeDeroulante } from '@/components/ui/Champ'
import { FORMATS, STATUTS } from '../libelles'
import type { ValeursSuivi } from '../schemas'
import { ChoixAppreciation } from './ChoixAppreciation'
import { dateIso } from '@/lib/format'

/** Champs du suivi personnel de lecture. */
export function ChampsSuivi({
  form,
  nombrePages,
  complet = true,
}: {
  form: UseFormReturn<ValeursSuivi>
  nombrePages?: number | null
  /** false : statut et format seulement (ajout rapide). */
  complet?: boolean
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form
  const statut = useWatch({ control, name: 'statut' })
  const appreciation = useWatch({ control, name: 'appreciation' })
  const [aujourdhui] = useState(() => dateIso())

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <ListeDeroulante libelle="Statut" erreur={errors.statut?.message} {...register('statut')}>
          {STATUTS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.libelle}
            </option>
          ))}
        </ListeDeroulante>
        <ListeDeroulante libelle="Format" erreur={errors.format?.message} {...register('format')}>
          {FORMATS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.libelle}
            </option>
          ))}
        </ListeDeroulante>
      </div>

      {complet && (
        <>
          <div className="grid gap-5 sm:grid-cols-3">
            <ChampTexte
              libelle="Page actuelle"
              inputMode="numeric"
              aide={nombrePages ? `sur ${nombrePages.toLocaleString('fr-FR')} pages` : undefined}
              erreur={errors.page_actuelle?.message}
              {...register('page_actuelle')}
            />
            <ChampTexte
              libelle="Commencé le"
              type="date"
              max={aujourdhui}
              facultatif
              erreur={errors.commence_le?.message}
              {...register('commence_le')}
            />
            {statut === 'termine' && (
              <ChampTexte
                libelle="Terminé le"
                type="date"
                max={aujourdhui}
                aide="Aujourd’hui si vide."
                erreur={errors.termine_le?.message}
                {...register('termine_le')}
              />
            )}
          </div>
          <ChoixAppreciation enregistrement={register('appreciation')} valeur={appreciation} />
        </>
      )}
    </div>
  )
}
