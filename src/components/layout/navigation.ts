import {
  BookA,
  ChartColumn,
  House,
  Library,
  MessagesSquare,
  NotebookPen,
  NotebookText,
  Plus,
  Target,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface EntreeNavigation {
  chemin: string
  libelle: string
  icone: LucideIcon
}

/**
 * Rubriques de la barre latérale, chacune avec son icône, dans l'ordre de
 * la maquette (Tableau de bord … Communautés). Seules les rubriques disponibles y figurent ;
 * les suivantes (vocabulaire, objectifs…) s'ajouteront à leur livraison.
 */
export const NAVIGATION: EntreeNavigation[] = [
  { chemin: '/tableau-de-bord', libelle: 'Tableau de bord', icone: House },
  { chemin: '/bibliotheque', libelle: 'Bibliothèque', icone: Library },
  { chemin: '/carnets', libelle: 'Carnets', icone: NotebookPen },
  { chemin: '/notes', libelle: 'Notes', icone: NotebookText },
  { chemin: '/vocabulaire', libelle: 'Vocabulaire', icone: BookA },
  { chemin: '/objectifs', libelle: 'Objectifs', icone: Target },
  { chemin: '/statistiques', libelle: 'Statistiques', icone: ChartColumn },
  { chemin: '/fil', libelle: 'Fil', icone: MessagesSquare },
  { chemin: '/communautes', libelle: 'Communautés', icone: Users },
]

/**
 * Barre d'onglets mobile : « Séance » au centre, mise en avant ; le dernier
 * onglet, « Menu », ouvre toutes les autres rubriques (voir MenuApplication).
 */
export const NAVIGATION_MOBILE: (EntreeNavigation & { principale?: boolean })[] = [
  { chemin: '/tableau-de-bord', libelle: 'Accueil', icone: House },
  { chemin: '/bibliotheque', libelle: 'Livres', icone: Library },
  { chemin: '/seances/nouvelle', libelle: 'Séance', icone: Plus, principale: true },
  { chemin: '/communautes', libelle: 'Communautés', icone: Users },
]
