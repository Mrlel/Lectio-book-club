import { z } from 'zod'

/** Champs communs à la création et à la modification d'une communauté. */
export const schemaCommunaute = z.object({
  nom: z.string().trim().min(3, 'Au moins 3 caractères.').max(120, '120 caractères au maximum.'),
  description: z.string().trim().max(2000, '2 000 caractères au maximum.'),
  visibilite: z.enum(['privee', 'publique'], { error: 'Choisissez une visibilité.' }),
})
