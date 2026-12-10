import { CLASSES_LIBELLE, CLASSES_SAISIE } from '@/components/ui/Champ'
import { clsx } from 'clsx'
import { useMesCommunautes } from '@/features/communautes/api'
import type { VisibiliteNote } from '@/types/api'
import { VISIBILITES } from '../libelles'

/**
 * « Qui peut la lire ? » : privée (par défaut), un cercle choisi, ou publique.
 * Seules les communautés actives dont je suis membre sont proposées.
 */
export function ChoixPortee({
  visibilite,
  communauteId,
  onChange,
  erreur,
}: {
  visibilite: VisibiliteNote
  communauteId: string
  onChange: (visibilite: VisibiliteNote, communauteId: string) => void
  erreur?: string | undefined
}) {
  const communautes = useMesCommunautes()
  const actives = communautes.data?.filter((communaute) => communaute.statut === 'active') ?? []

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={clsx('mb-2', CLASSES_LIBELLE)}>Qui peut la lire ?</legend>
      <div className="flex flex-wrap gap-2.5">
        {VISIBILITES.map(({ code, libelle, aide }) => {
          const indisponible = code === 'communaute' && actives.length === 0

          return (
            <label
              key={code}
              title={indisponible ? 'Rejoignez une communauté pour y partager vos notes.' : aide}
              className={clsx(
                'flex min-h-11 cursor-pointer items-center border px-4.5 font-medium transition-colors has-checked:border-encre has-checked:bg-encre has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
                indisponible
                  ? 'cursor-not-allowed border-ligne opacity-50'
                  : 'border-ligne hover:border-encre',
              )}
            >
              <input
                type="radio"
                name="visibilite"
                value={code}
                checked={visibilite === code}
                disabled={indisponible}
                onChange={() =>
                  onChange(code, code === 'communaute' ? communauteId || actives[0]?.id || '' : '')
                }
                className="sr-only"
              />
              {libelle}
            </label>
          )
        })}
      </div>
      {visibilite === 'communaute' && actives.length > 0 && (
        <label className="mt-1 flex flex-col gap-1">
          <span className="sr-only">Communauté</span>
          <select
            value={communauteId}
            onChange={(evenement) => onChange('communaute', evenement.target.value)}
            className={clsx(CLASSES_SAISIE, 'font-medium')}
          >
            {actives.map((communaute) => (
              <option key={communaute.id} value={communaute.id}>
                {communaute.nom}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="text-[13px] text-encre-douce">
        {VISIBILITES.find((v) => v.code === visibilite)?.aide}
      </p>
      {erreur && <p className="text-[13px] text-danger">{erreur}</p>}
    </fieldset>
  )
}
