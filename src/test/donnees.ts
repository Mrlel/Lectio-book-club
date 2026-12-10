import { http as mswHttp, HttpResponse } from 'msw'
import type {
  Carnet,
  ChoixLivre,
  Seance,
  Communaute,
  CompteursBibliotheque,
  EntreeBibliotheque,
  Livre,
  MembreCommunaute,
  Utilisateur,
  Citation,
  CompteursVocabulaire,
  MotVocabulaire,
  Note,
  Resume,
} from '@/types/api'
import { serveurTest } from './serveur'

/** En test (jsdom), les URL relatives sont résolues sur http://localhost:3000. */
export const api = (chemin: string) => `http://localhost:3000/api/v1${chemin}`

export function unUtilisateur(surcharges: Partial<Utilisateur> = {}): Utilisateur {
  return {
    id: 'u-1',
    nom: 'Aïcha Koné',
    pseudo: 'aicha',
    email: 'aicha@exemple.com',
    email_verifie: true,
    biographie: null,
    photo_url: null,
    langue: 'fr',
    fuseau_horaire: 'Africa/Abidjan',
    est_super_admin: false,
    cree_le: '2026-01-15T10:00:00+00:00',
    ...surcharges,
  }
}

export function uneCommunaute(surcharges: Partial<Communaute> = {}): Communaute {
  return {
    id: 'c-1',
    slug: 'club-du-jeudi',
    nom: 'Club du jeudi',
    description: 'Un jeudi sur deux.',
    visibilite: 'privee',
    statut: 'active',
    nombre_membres: 3,
    cree_le: '2026-02-01T10:00:00+00:00',
    mon_role: { code: 'proprietaire', libelle: 'Propriétaire' },
    mes_permissions: [
      'communaute.modifier',
      'membres.voir',
      'membres.exclure',
      'membres.attribuer_role',
    ],
    ...surcharges,
  }
}

export function unMembre(surcharges: Partial<MembreCommunaute> = {}): MembreCommunaute {
  return {
    id: 'm-1',
    utilisateur: { id: 'u-2', nom: 'Yao Brou', pseudo: 'yao' },
    role: { code: 'membre', libelle: 'Membre', niveau: 10 },
    rejoint_le: '2026-03-01T10:00:00+00:00',
    est_moi: false,
    actions: { changer_role: false, exclure: false },
    ...surcharges,
  }
}

export function page<T>(elements: T[]) {
  return {
    data: elements,
    meta: { current_page: 1, last_page: 1, per_page: 30, total: elements.length },
  }
}

/** Simule une session : /auth/user renvoie cet utilisateur (ou 401 si null). */
export function simulerSession(utilisateur: Utilisateur | null = unUtilisateur()) {
  serveurTest.use(
    mswHttp.get(api('/auth/user'), () =>
      utilisateur
        ? HttpResponse.json({ data: utilisateur })
        : HttpResponse.json({ message: 'Authentification requise.' }, { status: 401 }),
    ),
    mswHttp.get(
      'http://localhost:3000/sanctum/csrf-cookie',
      () => new HttpResponse(null, { status: 204 }),
    ),
    mswHttp.get(api('/my-communities'), () => HttpResponse.json({ data: [] })),
    // Cloche (toutes les pages) et invitations reçues : rien par défaut.
    mswHttp.get(api('/notifications/unread-count'), () =>
      HttpResponse.json({ data: { non_lues: 0 } }),
    ),
    mswHttp.get(api('/my-invitations'), () => HttpResponse.json({ data: [] })),
    // Écran « Aujourd'hui » et notes : réponses vides par défaut, qu'un test peut remplacer.
    mswHttp.get(api('/my-summary'), () => HttpResponse.json({ data: unResume() })),
    mswHttp.get(api('/my-library'), () => HttpResponse.json(pageBibliotheque([]))),
    mswHttp.get(api('/reading-notes'), () => HttpResponse.json(page([]))),
    mswHttp.get(api('/quotes'), () => HttpResponse.json(page([]))),
    mswHttp.get(api('/note-categories'), () => HttpResponse.json({ data: [] })),
    mswHttp.get(api('/vocabulary/review/next'), () =>
      HttpResponse.json({ data: [], meta: { a_revoir: 0 } }),
    ),
  )
}

export function unResume(surcharges: Partial<Resume> = {}): Resume {
  return {
    livres: { termines: 0, en_cours: 0, a_lire: 0 },
    objectifs: [],
    activite: [],
    seances: 0,
    minutes: 0,
    pages: 0,
    notes: 0,
    communautes: 0,
    serie: 0,
    vocabulaire: { total: 0, maitrises: 0, a_revoir: 0 },
    semaine: Array.from({ length: 7 }, (_, index) => ({
      date: `2026-12-0${index + 3}`,
      minutes: 0,
      pages: 0,
    })),
    ...surcharges,
  }
}

export function unLivre(surcharges: Partial<Livre> = {}): Livre {
  return {
    id: 'l-1',
    titre: 'Une si longue lettre',
    sous_titre: null,
    description: 'Roman épistolaire.',
    isbn_13: '9782070360246',
    isbn_10: '2070360245',
    editeur: 'Le Serpent à plumes',
    annee_publication: 1979,
    langue: 'fr',
    nombre_pages: 160,
    couverture_url: null,
    categorie: { id: 1, nom: 'Roman' },
    genres: [{ id: 11, nom: 'Roman épistolaire' }],
    auteurs: [{ id: 'a-1', nom_complet: 'Mariama Bâ', role: 'auteur' }],
    ...surcharges,
  }
}

export function uneEntree(surcharges: Partial<EntreeBibliotheque> = {}): EntreeBibliotheque {
  return {
    id: 'e-1',
    statut: 'en_cours',
    format: 'papier',
    page_actuelle: 40,
    progression: 25,
    commence_le: '2026-11-02',
    termine_le: null,
    appreciation: null,
    derniere_lecture_le: '2026-12-01T18:00:00+00:00',
    ajoute_le: '2026-11-01T10:00:00+00:00',
    livre: unLivre(),
    fichier: null,
    peut_modifier_fiche: true,
    ...surcharges,
  }
}

export function pageBibliotheque(
  entrees: EntreeBibliotheque[],
  compteurs: Partial<CompteursBibliotheque> = {},
) {
  return {
    ...page(entrees),
    compteurs: {
      tous: entrees.length,
      a_lire: 0,
      en_cours: 0,
      termine: 0,
      abandonne: 0,
      en_pause: 0,
      ...compteurs,
    },
  }
}

/** Référentiels utilisés par le formulaire de fiche. */
export function simulerReferentiels() {
  serveurTest.use(
    mswHttp.get(api('/categories'), () =>
      HttpResponse.json({
        data: [
          { id: 1, nom: 'Roman' },
          { id: 2, nom: 'Essai' },
        ],
      }),
    ),
    mswHttp.get(api('/genres'), () =>
      HttpResponse.json({
        data: [
          { id: 11, nom: 'Roman épistolaire' },
          { id: 12, nom: 'Classique' },
        ],
      }),
    ),
    mswHttp.get(api('/authors'), () => HttpResponse.json({ data: [] })),
  )
}

export function unCarnet(surcharges: Partial<Carnet> = {}): Carnet {
  return {
    id: 'k-1',
    titre: 'Lectures de l’été',
    description: 'Romans africains.',
    couleur: '#2C4A3B',
    visibilite: 'prive',
    communaute: null,
    archive_le: null,
    est_auteur: true,
    cree_le: '2026-11-01T10:00:00+00:00',
    modifie_le: '2026-12-01T10:00:00+00:00',
    ...surcharges,
  }
}

export function unChoixLivre(surcharges: Partial<ChoixLivre> = {}): ChoixLivre {
  return {
    id: 'e-1',
    livre_id: 'l-1',
    titre: 'Une si longue lettre',
    auteurs: ['Mariama Bâ'],
    statut: 'en_cours',
    page_actuelle: 42,
    nombre_pages: 165,
    ...surcharges,
  }
}

export function uneSeance(surcharges: Partial<Seance> = {}): Seance {
  return {
    id: 's-1',
    date_lecture: '2026-12-08',
    heure_debut: '20:30',
    heure_fin: '21:15',
    page_debut: 42,
    page_fin: 78,
    pages_lues: 36,
    duree_minutes: 45,
    resume: 'Ramatoulaye écrit à Aïssatou.',
    ressenti: 'Ému',
    notes_complementaires: null,
    carnet: { id: 'k-1', titre: 'Lectures de l’été' },
    livre: {
      entree_id: 'e-1',
      id: 'l-1',
      titre: 'Une si longue lettre',
      auteurs: [{ id: 'a-1', nom_complet: 'Mariama Bâ', role: 'auteur' }],
      couverture_url: null,
      nombre_pages: 165,
    },
    est_auteur: true,
    cree_le: '2026-12-08T21:20:00+00:00',
    ...surcharges,
  }
}

export function uneNote(surcharges: Partial<Note> = {}): Note {
  return {
    id: 'n-1',
    type: 'reflexion',
    titre: null,
    contenu: 'La lettre devient **un lieu où l’on peut tout dire**.',
    page: 58,
    visibilite: 'privee',
    communaute: null,
    partagee_le: null,
    livre: {
      id: 'l-1',
      titre: 'Une si longue lettre',
      auteurs: ['Mariama Bâ'],
      couverture_url: null,
    },
    seance: null,
    categorie: null,
    est_auteur: true,
    cree_le: '2026-12-09T10:00:00+00:00',
    modifie_le: '2026-12-09T10:00:00+00:00',
    ...surcharges,
  }
}

export function uneCitation(surcharges: Partial<Citation> = {}): Citation {
  return {
    id: 'q-1',
    texte: 'Le bonheur n’est pas un dû.',
    attribution: 'Mariama Bâ',
    commentaire: null,
    page: 12,
    visibilite: 'privee',
    communaute: null,
    partagee_le: null,
    livre: {
      id: 'l-1',
      titre: 'Une si longue lettre',
      auteurs: ['Mariama Bâ'],
      couverture_url: null,
    },
    seance: null,
    est_auteur: true,
    cree_le: '2026-12-09T10:00:00+00:00',
    modifie_le: '2026-12-09T10:00:00+00:00',
    ...surcharges,
  }
}

export function unMot(surcharges: Partial<MotVocabulaire> = {}): MotVocabulaire {
  return {
    id: 'm-1',
    mot: 'opiniâtre',
    definition: 'Qui persiste avec ténacité dans une idée ou une action.',
    nature_grammaticale: 'adjectif',
    exemple: 'Il garda une volonté opiniâtre jusqu’au bout.',
    synonymes: ['tenace'],
    antonymes: [],
    livre: { id: 'l-1', titre: 'Une si longue lettre', couverture_url: null },
    page: 61,
    statut: 'en_apprentissage',
    niveau_maitrise: 2,
    nombre_revisions: 3,
    prochaine_revision_le: '2026-12-09T08:00:00+00:00',
    a_revoir: true,
    maitrise_le: null,
    ajoute_le: '2026-12-01T10:00:00+00:00',
    modifie_le: '2026-12-01T10:00:00+00:00',
    ...surcharges,
  }
}

export function pageVocabulaire(
  mots: MotVocabulaire[],
  compteurs: Partial<CompteursVocabulaire> = {},
  lettres: string[] = ['o'],
) {
  return {
    ...page(mots),
    compteurs: {
      tous: mots.length,
      nouveau: 0,
      en_apprentissage: mots.length,
      maitrise: 0,
      a_revoir: 0,
      ...compteurs,
    },
    lettres,
  }
}
