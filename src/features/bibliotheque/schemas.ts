import { z } from 'zod'
import { isbnValide } from '@/lib/isbn'
import type { EntreeBibliotheque, Livre, PropositionIsbn } from '@/types/api'
import type { DonneesFiche, DonneesSuivi } from './api'

const entierFacultatif = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .refine(
      (valeur) => valeur === '' || (/^-?\d+$/.test(valeur) && +valeur >= min && +valeur <= max),
      message,
    )

const versEntier = (valeur: string) => (valeur.trim() === '' ? null : Number(valeur))
const versTexte = (valeur: string) => (valeur.trim() === '' ? null : valeur.trim())

/** Fiche bibliographique : les champs numériques sont saisis comme du texte. */
export const schemaFiche = z.object({
  titre: z.string().trim().min(1, 'Indiquez le titre.').max(255, '255 caractères au maximum.'),
  sous_titre: z.string().trim().max(255, '255 caractères au maximum.'),
  auteurs: z
    .array(
      z.object({
        nom: z
          .string()
          .trim()
          .min(2, 'Au moins 2 caractères.')
          .max(150, '150 caractères au maximum.'),
        role: z.enum(['auteur', 'traducteur', 'illustrateur', 'prefacier']),
      }),
    )
    .min(1, 'Indiquez au moins un auteur.')
    .max(10, '10 contributeurs au maximum.'),
  isbn: z
    .string()
    .trim()
    .refine(
      (valeur) => valeur === '' || isbnValide(valeur),
      'ISBN invalide : vérifiez ses 10 ou 13 chiffres.',
    ),
  editeur: z.string().trim().max(150, '150 caractères au maximum.'),
  annee_publication: entierFacultatif(-3000, new Date().getFullYear() + 1, 'Année invalide.'),
  langue: z.string(),
  nombre_pages: entierFacultatif(1, 20000, 'Entre 1 et 20 000 pages.'),
  categorie_id: z.string(),
  genres: z.array(z.string()).max(5, '5 genres au maximum.'),
  description: z.string().trim().max(5000, '5 000 caractères au maximum.'),
})

export type ValeursFiche = z.infer<typeof schemaFiche>

export const ficheVide: ValeursFiche = {
  titre: '',
  sous_titre: '',
  auteurs: [{ nom: '', role: 'auteur' }],
  isbn: '',
  editeur: '',
  annee_publication: '',
  langue: 'fr',
  nombre_pages: '',
  categorie_id: '',
  genres: [],
  description: '',
}

export function ficheDepuisLivre(livre: Livre): ValeursFiche {
  return {
    titre: livre.titre,
    sous_titre: livre.sous_titre ?? '',
    auteurs: livre.auteurs.length
      ? livre.auteurs.map(({ nom_complet, role }) => ({ nom: nom_complet, role }))
      : ficheVide.auteurs,
    isbn: livre.isbn_13 ?? '',
    editeur: livre.editeur ?? '',
    annee_publication: livre.annee_publication?.toString() ?? '',
    langue: livre.langue ?? '',
    nombre_pages: livre.nombre_pages?.toString() ?? '',
    categorie_id: livre.categorie?.id.toString() ?? '',
    genres: livre.genres.map((genre) => genre.id.toString()),
    description: livre.description ?? '',
  }
}

export function ficheDepuisProposition(proposition: PropositionIsbn): ValeursFiche {
  return {
    ...ficheVide,
    titre: proposition.titre,
    sous_titre: proposition.sous_titre ?? '',
    auteurs: proposition.auteurs.length
      ? proposition.auteurs.map((nom) => ({ nom, role: 'auteur' as const }))
      : ficheVide.auteurs,
    isbn: proposition.isbn,
    editeur: proposition.editeur ?? '',
    annee_publication: proposition.annee_publication?.toString() ?? '',
    nombre_pages: proposition.nombre_pages?.toString() ?? '',
  }
}

export function versDonneesFiche(valeurs: ValeursFiche): DonneesFiche {
  return {
    titre: valeurs.titre.trim(),
    sous_titre: versTexte(valeurs.sous_titre),
    description: versTexte(valeurs.description),
    isbn: versTexte(valeurs.isbn),
    editeur: versTexte(valeurs.editeur),
    annee_publication: versEntier(valeurs.annee_publication),
    langue: versTexte(valeurs.langue),
    nombre_pages: versEntier(valeurs.nombre_pages),
    categorie_id: versEntier(valeurs.categorie_id),
    genres: valeurs.genres.map(Number),
    auteurs: valeurs.auteurs.map(({ nom, role }) => ({ nom: nom.trim(), role })),
  }
}

/** Suivi personnel de lecture. */
export const schemaSuivi = z.object({
  statut: z.enum(['a_lire', 'en_cours', 'termine', 'en_pause', 'abandonne']),
  format: z.enum(['papier', 'numerique', 'audio']),
  page_actuelle: entierFacultatif(0, 20000, 'Page invalide.'),
  commence_le: z.string(),
  termine_le: z.string(),
  appreciation: z.string(),
})

export type ValeursSuivi = z.infer<typeof schemaSuivi>

export function suiviDepuisEntree(entree: EntreeBibliotheque): ValeursSuivi {
  return {
    statut: entree.statut,
    format: entree.format,
    page_actuelle: entree.page_actuelle.toString(),
    commence_le: entree.commence_le ?? '',
    termine_le: entree.termine_le ?? '',
    appreciation: entree.appreciation?.toString() ?? '',
  }
}

export function versDonneesSuivi(valeurs: ValeursSuivi): DonneesSuivi {
  return {
    statut: valeurs.statut,
    format: valeurs.format,
    page_actuelle: versEntier(valeurs.page_actuelle) ?? 0,
    commence_le: versTexte(valeurs.commence_le),
    // Sans date de fin saisie, l'API la fixe à aujourd'hui pour un livre terminé.
    ...(valeurs.statut === 'termine' && valeurs.termine_le
      ? { termine_le: valeurs.termine_le }
      : {}),
    appreciation: versEntier(valeurs.appreciation),
  }
}

/** Champs de fiche, pour rattacher les erreurs de l'API (préfixées « livre. » à l'ajout). */
export const CHAMPS_FICHE = [
  'titre',
  'sous_titre',
  'isbn',
  'editeur',
  'annee_publication',
  'langue',
  'nombre_pages',
  'categorie_id',
  'genres',
  'description',
  'auteurs',
] as const
