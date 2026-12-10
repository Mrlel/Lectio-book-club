/**
 * Livres qui défilent sur la page d'accueil.
 *
 * Pour afficher une vraie couverture : déposer l'image dans
 * `frontend/public/accueil/livres/` sous le nom indiqué par `image`
 * (JPEG, PNG ou WebP, environ 400 × 600 px, au format portrait 2:3).
 * Tant que le fichier n'existe pas, une couverture typographique aux
 * couleurs de Lectorum s'affiche à sa place.
 */
export interface LivreCelebre {
  titre: string
  auteur: string
  /** Adresse publique de l'image (dossier `public/`). */
  image: string
  /** Couleurs de la couverture de remplacement. */
  fond: string
  encre: string
}

const dossier = '/accueil/livres'

/**
 * Grands livres d'auteurs africains : romans, histoire, spiritualité.
 * Les deux bandes de la page d'accueil se partagent la liste.
 */
export const LIVRES_CELEBRES: LivreCelebre[] = [
  {
    titre: 'Une si longue lettre',
    auteur: 'Mariama Bâ',
    image: `${dossier}/une-si-longue-lettre.jpg`,
    fond: '#7E3B28',
    encre: '#F6E7D3',
  },
  {
    titre: 'Soundjata ou l’épopée mandingue',
    auteur: 'Djibril Tamsir Niane',
    image: `${dossier}/soundjata-ou-l-epopee-mandingue.jpg`,
    fond: '#2C4A3B',
    encre: '#EFE6CF',
  },
  {
    titre: 'Les Confessions',
    auteur: 'Saint Augustin',
    image: `${dossier}/les-confessions.jpg`,
    fond: '#C08A2E',
    encre: '#1E2420',
  },
  {
    titre: 'L’Aventure ambiguë',
    auteur: 'Cheikh Hamidou Kane',
    image: `${dossier}/l-aventure-ambigue.jpg`,
    fond: '#27405C',
    encre: '#F2E6C9',
  },
  {
    titre: 'Nations nègres et culture',
    auteur: 'Cheikh Anta Diop',
    image: `${dossier}/nations-negres-et-culture.jpg`,
    fond: '#1E2420',
    encre: '#E9C9A8',
  },
  {
    titre: 'Vie et enseignement de Tierno Bokar',
    auteur: 'Amadou Hampâté Bâ',
    image: `${dossier}/vie-et-enseignement-de-tierno-bokar.jpg`,
    fond: '#4F5D4A',
    encre: '#F2EBDD',
  },
  {
    titre: 'Le monde s’effondre',
    auteur: 'Chinua Achebe',
    image: `${dossier}/le-monde-s-effondre.jpg`,
    fond: '#8A5A44',
    encre: '#F6E7D3',
  },
  {
    titre: 'Un long chemin vers la liberté',
    auteur: 'Nelson Mandela',
    image: `${dossier}/un-long-chemin-vers-la-liberte.jpg`,
    fond: '#CC3A0C',
    encre: '#FFFFFF',
  },
  {
    titre: 'Massalikoul Djinane',
    auteur: 'Cheikh Ahmadou Bamba',
    image: `${dossier}/massalikoul-djinane.jpg`,
    fond: '#7E3B28',
    encre: '#F6E7D3',
  },
  {
    titre: 'L’Enfant noir',
    auteur: 'Camara Laye',
    image: `${dossier}/l-enfant-noir.jpg`,
    fond: '#2C4A3B',
    encre: '#EFE6CF',
  },
  {
    titre: 'Histoire de l’Afrique noire',
    auteur: 'Joseph Ki-Zerbo',
    image: `${dossier}/histoire-de-l-afrique-noire.jpg`,
    fond: '#C08A2E',
    encre: '#1E2420',
  },
  {
    titre: 'Le Pauvre Christ de Bomba',
    auteur: 'Mongo Beti',
    image: `${dossier}/le-pauvre-christ-de-bomba.jpg`,
    fond: '#27405C',
    encre: '#F2E6C9',
  },
  {
    titre: 'Les Soleils des indépendances',
    auteur: 'Ahmadou Kourouma',
    image: `${dossier}/les-soleils-des-independances.jpg`,
    fond: '#1E2420',
    encre: '#E9C9A8',
  },
  {
    titre: 'Les Bouts de bois de Dieu',
    auteur: 'Sembène Ousmane',
    image: `${dossier}/les-bouts-de-bois-de-dieu.jpg`,
    fond: '#4F5D4A',
    encre: '#F2EBDD',
  },
  {
    titre: 'Pas d’avenir sans pardon',
    auteur: 'Desmond Tutu',
    image: `${dossier}/pas-d-avenir-sans-pardon.jpg`,
    fond: '#8A5A44',
    encre: '#F6E7D3',
  },
  {
    titre: 'Amkoullel, l’enfant peul',
    auteur: 'Amadou Hampâté Bâ',
    image: `${dossier}/amkoullel-l-enfant-peul.jpg`,
    fond: '#CC3A0C',
    encre: '#FFFFFF',
  },
  {
    titre: 'Climbié',
    auteur: 'Bernard Dadié',
    image: `${dossier}/climbie.jpg`,
    fond: '#7E3B28',
    encre: '#F6E7D3',
  },
  {
    titre: 'Le Vieux Nègre et la Médaille',
    auteur: 'Ferdinand Oyono',
    image: `${dossier}/le-vieux-negre-et-la-medaille.jpg`,
    fond: '#2C4A3B',
    encre: '#EFE6CF',
  },
]
