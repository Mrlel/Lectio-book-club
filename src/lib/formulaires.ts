import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { normaliserErreur } from './http'

/**
 * Reporte les erreurs de validation renvoyées par l'API (422) sur les champs
 * du formulaire. `correspondance` traduit un nom de champ serveur vers le nom
 * du champ du formulaire lorsqu'ils diffèrent (ex. « name » → « nom »).
 * Retourne le message général à afficher, ou null si tout a été rattaché.
 */
export function appliquerErreursServeur<T extends FieldValues>(
  erreur: unknown,
  setError: UseFormSetError<T>,
  champs: readonly Path<T>[],
  correspondance: Partial<Record<string, Path<T>>> = {},
): string | null {
  const erreurApi = normaliserErreur(erreur)

  if (!erreurApi.estValidation) {
    return erreurApi.message
  }

  let nonRattachee: string | null = null

  for (const [cle, messages] of Object.entries(erreurApi.erreurs)) {
    const champ = correspondance[cle] ?? (champs.includes(cle as Path<T>) ? (cle as Path<T>) : null)
    const message = messages[0] ?? erreurApi.message

    if (champ) {
      setError(champ, { type: 'serveur', message }, { shouldFocus: nonRattachee === null })
    } else {
      nonRattachee ??= message
    }
  }

  return nonRattachee
}

/** N'accepte qu'un chemin interne (« /… », jamais « //… » ni une URL absolue). */
export function cheminRetourSur(
  retour: string | null | undefined,
  defaut = '/tableau-de-bord',
): string {
  if (!retour || !retour.startsWith('/') || retour.startsWith('//') || retour.startsWith('/\\')) {
    return defaut
  }

  return retour
}
