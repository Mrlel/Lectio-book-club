import { z } from 'zod'

/**
 * Règles de saisie côté client. Elles évitent un aller-retour inutile ;
 * le serveur reste seul juge et ses messages sont affichés tels quels.
 */
export const email = z
  .string()
  .trim()
  .min(1, 'Indiquez votre adresse e-mail.')
  .pipe(z.email('Cette adresse e-mail n’est pas valide.'))

export const nouveauMotDePasse = z
  .string()
  .min(12, 'Au moins 12 caractères.')
  .regex(/\p{L}/u, 'Au moins une lettre.')
  .regex(/\d/, 'Au moins un chiffre.')

export const pseudo = z
  .string()
  .trim()
  .min(3, 'Au moins 3 caractères.')
  .max(40, '40 caractères au maximum.')
  .regex(/^[\p{L}\p{N}_.-]+$/u, 'Lettres, chiffres, points, tirets et soulignés uniquement.')

export const nom = z
  .string()
  .trim()
  .min(2, 'Au moins 2 caractères.')
  .max(100, '100 caractères au maximum.')

/** Ajoute la vérification « les deux mots de passe correspondent ». */
export function avecConfirmation<
  S extends z.ZodObject<{ password: z.ZodType<string>; password_confirmation: z.ZodType<string> }>,
>(schema: S) {
  return schema.refine((valeurs) => valeurs.password === valeurs.password_confirmation, {
    message: 'Les deux mots de passe ne correspondent pas.',
    path: ['password_confirmation'],
  })
}

export const AIDE_MOT_DE_PASSE = 'Au moins 12 caractères, avec des lettres et des chiffres.'
