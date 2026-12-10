/**
 * Types des réponses de l'API v1 (miroir des API Resources Laravel).
 * Toute réponse est enveloppée dans { data: … } ; les listes paginées
 * ajoutent { links, meta }.
 */

export interface Enveloppe<T> {
  data: T
}

export interface Pagination<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface Utilisateur {
  id: string
  nom: string
  pseudo: string
  email: string
  email_verifie: boolean
  biographie: string | null
  /** Photo de profil (facultative), sinon les initiales. */
  photo_url: string | null
  langue: 'fr' | 'en'
  fuseau_horaire: string
  est_super_admin: boolean
  cree_le: string | null
}

export interface ProfilPublic {
  id: string
  nom: string
  pseudo: string
  photo_url?: string | null
}

export interface SessionUtilisateur {
  id: string
  adresse_ip: string | null
  navigateur: string
  derniere_activite: string
  est_courante: boolean
}

export type CodeRole = 'proprietaire' | 'administrateur' | 'moderateur' | 'membre'
export type CodeRoleAttribuable = Exclude<CodeRole, 'proprietaire'>
export type Visibilite = 'publique' | 'privee'
export type StatutCommunaute = 'active' | 'fermee' | 'suspendue'
export type ModeAdhesion = 'sur_demande' | 'sur_invitation'

export type CodePermission =
  | 'communaute.modifier'
  | 'communaute.consulter_journal'
  | 'membres.voir'
  | 'membres.inviter'
  | 'membres.gerer_demandes'
  | 'membres.exclure'
  | 'membres.attribuer_role'
  | 'publications.publier'
  | 'publications.moderer'
  | 'publications.epingler'
  | 'commentaires.moderer'
  | 'signalements.traiter'

export interface RoleResume {
  code: CodeRole
  libelle: string
}

/** Communauté telle que vue par un non-membre (découverte, fiche publique). */
export interface CommunautePublique {
  /** Image carrée facultative (sinon les initiales du nom). */
  image_url?: string | null
  id: string
  slug: string
  nom: string
  description: string | null
  visibilite: Visibilite
  nombre_membres: number
  cree_le: string | null
  /** Découverte et fiche publique : l'utilisateur en est-il membre ? */
  est_membre?: boolean
  /** « sur_demande » : on peut demander à rejoindre ; « sur_invitation » : invitation seulement. */
  mode_adhesion?: ModeAdhesion
  /** Demande d'adhésion en attente de l'utilisateur. */
  ma_demande?: { id: string; cree_le: string } | null
}

/** Fiche complète : mon_role et mes_permissions ne sont présents que pour un membre. */
export interface Communaute extends CommunautePublique {
  statut?: StatutCommunaute
  mon_role?: RoleResume
  mes_permissions?: CodePermission[]
  /** Peut créer des invitations (permission ou réglage « les membres peuvent inviter »). */
  peut_inviter?: boolean
  /** Pour qui gère les demandes. */
  demandes_en_attente?: number
}

export type EtatInvitation = 'active' | 'expiree' | 'epuisee' | 'revoquee'

export interface Invitation {
  id: string
  libelle: string | null
  /** 4 derniers caractères : le code complet n'est montré qu'à la création. */
  code_fin: string
  etat: EtatInvitation
  utilisations_max: number | null
  nombre_utilisations: number
  expire_le: string | null
  revoquee_le: string | null
  cree_le: string
  auteur?: { nom: string } | null
  /** Invitation adressée à un lecteur précis. */
  destinataire?: { nom: string; pseudo: string } | null
}

export interface InvitationCreee {
  data: Invitation
  code: string
  lien: string
}

export interface ApercuInvitation {
  slug: string
  nom: string
  description: string | null
  visibilite: Visibilite
  nombre_membres: number
  est_membre: boolean
}

export type StatutDemande = 'en_attente' | 'acceptee' | 'refusee' | 'annulee'

export interface DemandeAdhesion {
  id: string
  statut: StatutDemande
  message: string | null
  motif_refus: string | null
  cree_le: string
  traitee_le: string | null
  utilisateur?: ProfilPublic
  communaute?: { slug: string; nom: string }
}

export interface MembreExclu {
  id: string
  utilisateur: ProfilPublic
  exclu_le: string | null
  motif: string | null
  exclu_par: { nom: string | null } | null
}

export interface EntreeJournal {
  id: number
  action: string
  libelle: string
  acteur: { nom: string } | null
  cible: string | null
  le: string
}

export interface MaCommunaute extends Omit<CommunautePublique, 'cree_le'> {
  statut: StatutCommunaute
  mon_role: RoleResume
  rejoint_le: string
}

export interface MembreCommunaute {
  id: string
  utilisateur: ProfilPublic
  role: RoleResume & { niveau: number }
  rejoint_le: string
  est_moi: boolean
  actions: { changer_role: boolean; exclure: boolean }
}

export interface ParametresCommunaute {
  mode_adhesion: ModeAdhesion
  membres_peuvent_inviter: boolean
  moderation_prealable: boolean
  regles: string | null
  langue: 'fr' | 'en'
}

export interface ConfigurationPermissions {
  roles: { code: CodeRoleAttribuable; libelle: string }[]
  permissions: { code: CodePermission; libelle: string; groupe: string }[]
  matrice: Record<CodeRoleAttribuable, Record<CodePermission, boolean>>
}

/* ---------------------------------------------------------------------------
 * Bibliothèque et catalogue
 * ------------------------------------------------------------------------- */

export type StatutLecture = 'a_lire' | 'en_cours' | 'termine' | 'abandonne' | 'en_pause'
export type FormatLivre = 'papier' | 'numerique' | 'audio'
export type RoleAuteur = 'auteur' | 'traducteur' | 'illustrateur' | 'prefacier'
export type TriBibliotheque = 'ajout' | 'lecture' | 'titre'

/** Entrée d'un référentiel (catégorie, genre). */
export interface Referentiel {
  id: number
  nom: string
}

export interface AuteurResume {
  id: string
  nom_complet: string
}

export interface Contributeur extends AuteurResume {
  role: RoleAuteur
}

/** Fiche du catalogue global, partagée entre les bibliothèques. */
export interface Livre {
  id: string
  titre: string
  sous_titre: string | null
  description: string | null
  isbn_13: string | null
  isbn_10: string | null
  editeur: string | null
  annee_publication: number | null
  langue: string | null
  nombre_pages: number | null
  couverture_url: string | null
  categorie: Referentiel | null
  genres: Referentiel[]
  auteurs: Contributeur[]
  /** Présent dans les résultats de recherche : entrée de ma bibliothèque, ou null. */
  mon_entree_id?: string | null
}

/** Livre de ma bibliothèque, avec mon suivi de lecture. */
export interface EntreeBibliotheque {
  id: string
  statut: StatutLecture
  format: FormatLivre
  page_actuelle: number
  /** Pourcentage lu, null si le nombre de pages est inconnu. */
  progression: number | null
  commence_le: string | null
  termine_le: string | null
  appreciation: number | null
  derniere_lecture_le: string | null
  ajoute_le: string
  livre: Livre
  /** Fourni pour une fiche consultée seule. */
  peut_modifier_fiche?: boolean
  nombre_seances?: number
  nombre_notes?: number
  nombre_citations?: number
  /** PDF du livre déposé par le lecteur (privé). */
  fichier: FichierLivre | null
}

export interface FichierLivre {
  nom: string | null
  /** Octets. */
  taille: number | null
  ajoute_le: string | null
  /** Dernière page lue dans le fichier. */
  page: number | null
}

export type CompteursBibliotheque = Record<'tous' | StatutLecture, number>

export interface PageBibliotheque extends Pagination<EntreeBibliotheque> {
  compteurs: CompteursBibliotheque
}

export interface FiltresDisponibles {
  auteurs: AuteurResume[]
  genres: Referentiel[]
}

/** Proposition d'Open Library, à vérifier par l'utilisateur. */
export interface PropositionIsbn {
  titre: string
  sous_titre: string | null
  auteurs: string[]
  editeur: string | null
  annee_publication: number | null
  nombre_pages: number | null
  isbn: string
}

export type ResultatIsbn =
  { source: 'catalogue'; livre: Livre } | { source: 'open_library'; proposition: PropositionIsbn }

/* ---------------------------------------------------------------------------
 * Carnets de lecture
 * ------------------------------------------------------------------------- */

export type VisibiliteCarnet = 'prive' | 'communaute'

export interface Carnet {
  id: string
  titre: string
  description: string | null
  couleur: string | null
  visibilite: VisibiliteCarnet
  communaute: { id: string; slug: string; nom: string } | null
  archive_le: string | null
  /** Totaux des séances (listes et carnet consulté seul). */
  statistiques?: { seances: number; pages: number; minutes: number }
  est_auteur: boolean
  /** Profil public de l'auteur, fourni à un autre lecteur (carnet partagé). */
  auteur?: ProfilPublic
  cree_le: string
  modifie_le: string
}

/** Livre de ma bibliothèque, sous forme compacte (listes de choix). */
export interface ChoixLivre {
  id: string
  livre_id: string
  titre: string
  auteurs: string[]
  statut: StatutLecture
  page_actuelle: number
  nombre_pages: number | null
}

export interface Seance {
  id: string
  /** AAAA-MM-JJ */
  date_lecture: string
  /** HH:MM */
  heure_debut: string | null
  heure_fin: string | null
  page_debut: number | null
  page_fin: number | null
  pages_lues: number
  duree_minutes: number
  resume: string | null
  ressenti: string | null
  notes_complementaires: string | null
  carnet?: { id: string; titre: string }
  livre: {
    /** Fourni à l'auteur seulement. */
    entree_id?: string
    id: string
    titre: string
    auteurs: { id: string; nom_complet: string; role: RoleAuteur }[]
    couverture_url: string | null
    nombre_pages: number | null
  }
  est_auteur: boolean
  cree_le: string
}

export type TypeNote =
  'idee_principale' | 'passage_important' | 'reflexion' | 'question' | 'critique'
export type VisibiliteNote = 'privee' | 'communaute' | 'publique'

/** Champs communs aux notes et aux citations. */
export interface ContenuPartageable {
  id: string
  page: number | null
  visibilite: VisibiliteNote
  communaute: { id: string; slug: string; nom: string } | null
  partagee_le: string | null
  livre: { id: string; titre: string; auteurs: string[]; couverture_url: string | null }
  /** Fourni à l'auteur seulement. */
  seance?: { id: string; date_lecture: string } | null
  est_auteur: boolean
  /** Profil public de l'auteur, fourni aux autres lecteurs. */
  auteur?: ProfilPublic
  cree_le: string
  modifie_le: string
}

export interface Note extends ContenuPartageable {
  type: TypeNote
  titre: string | null
  /** Markdown restreint (rendu sans HTML). */
  contenu: string
  /** Fourni à l'auteur seulement. */
  categorie?: { id: string; nom: string; couleur: string | null } | null
}

export interface Citation extends ContenuPartageable {
  texte: string
  attribution: string
  commentaire: string | null
}

export interface CategorieNote {
  id: string
  nom: string
  couleur: string | null
  nombre_notes: number
}

/** Chiffres de l'écran « Aujourd'hui ». */
export interface Resume {
  livres: { termines: number; en_cours: number; a_lire: number }
  seances: number
  minutes: number
  pages: number
  notes: number
  communautes: number
  /** Jours de lecture consécutifs. */
  serie: number
  vocabulaire: { total: number; maitrises: number; a_revoir: number }
  semaine: { date: string; minutes: number; pages: number }[]
  /** Objectifs actifs (4 au plus), avec la période en cours. */
  objectifs: Objectif[]
  /** 5 derniers évènements, du plus récent au plus ancien. */
  activite: EvenementActivite[]
}

export type EvenementActivite = { quand: string; lien?: string | null } & (
  | { type: 'seance'; minutes: number; livre: string }
  | { type: 'mots'; nombre: number }
  | { type: 'note' | 'citation'; page: number | null; livre: string }
  | { type: 'cercle'; notification: NotificationLectio }
)

export type TypeObjectif = 'livres' | 'pages' | 'minutes' | 'mots' | 'seances'
export type PeriodeObjectif = 'jour' | 'semaine' | 'mois' | 'annee'

export interface PeriodeProgression {
  debut: string
  fin: string
  valeur: number
  cible: number
  /** Plafonné à 100. */
  pourcentage: number
  atteint: boolean
  atteint_le: string | null
}

export interface ProgressionCourante extends PeriodeProgression {
  reste: number
  jours_restants: number
  /** Valeur à avoir atteinte aujourd'hui pour finir à temps (au prorata des jours). */
  attendu: number
}

export interface Objectif {
  id: string
  type: TypeObjectif
  periode: PeriodeObjectif
  valeur_cible: number
  date_debut: string
  date_fin: string | null
  actif: boolean
  rappel_actif: boolean
  termine: boolean
  courante: ProgressionCourante | null
  /** Sur la page d'un objectif : de la période en cours à la plus ancienne. */
  historique?: PeriodeProgression[]
  cree_le: string
}

export interface TotauxStatistiques {
  minutes: number
  pages: number
  seances: number
  jours_lecture: number
  livres_termines: number
  mots: number
  notes: number
}

export interface LivreStatistique {
  id: string
  livre_id: string
  titre: string
  auteurs: string[]
  couverture_url: string | null
}

export interface Statistiques {
  periode: 'semaine' | 'mois' | 'annee'
  debut: string
  fin: string
  precedente: string
  suivante: string | null
  premiere_lecture: string | null
  totaux: TotauxStatistiques
  precedents: TotauxStatistiques
  /** Un point par jour (semaine, mois) ou par mois (année) ; `cle` : AAAA-MM-JJ ou AAAA-MM. */
  serie: { cle: string; minutes: number; pages: number; seances: number }[]
  livres: (LivreStatistique & { minutes: number; pages: number; seances: number })[]
  termines: (LivreStatistique & { termine_le: string | null; appreciation: number | null })[]
}

export type NatureGrammaticale =
  | 'nom'
  | 'verbe'
  | 'adjectif'
  | 'adverbe'
  | 'pronom'
  | 'preposition'
  | 'conjonction'
  | 'interjection'
  | 'determinant'
  | 'locution'
  | 'autre'
export type StatutMot = 'nouveau' | 'en_apprentissage' | 'maitrise'
export type TypeExercice =
  'carte_memoire' | 'qcm_definition' | 'qcm_mot' | 'saisie_mot' | 'phrase_a_completer'

export interface MotVocabulaire {
  id: string
  mot: string
  definition: string
  nature_grammaticale: NatureGrammaticale
  exemple: string | null
  synonymes: string[]
  antonymes: string[]
  livre: { id: string; titre: string; couverture_url: string | null } | null
  page: number | null
  statut: StatutMot
  /** De 0 à 5. */
  niveau_maitrise: number
  nombre_revisions: number
  prochaine_revision_le: string | null
  a_revoir: boolean
  maitrise_le: string | null
  seances?: { id: string; date_lecture: string }[]
  ajoute_le: string
  modifie_le: string
}

export interface CompteursVocabulaire {
  tous: number
  nouveau: number
  en_apprentissage: number
  maitrise: number
  a_revoir: number
}

export interface PageVocabulaire extends Pagination<MotVocabulaire> {
  compteurs: CompteursVocabulaire
  /** Initiales présentes (« # » pour les mots qui ne commencent pas par une lettre). */
  lettres: string[]
}

export interface Exercice {
  mot_vocabulaire_id: string
  type_exercice: TypeExercice
  nature_grammaticale: NatureGrammaticale
  question: {
    mot?: string
    definition?: string
    phrase?: string
    indice?: { premiere_lettre: string; longueur: number }
  }
  /** Carte mémoire : la réponse, à dévoiler. */
  verso?: { definition: string; exemple: string | null; synonymes: string[] }
  /** Choix multiple : quatre propositions, l'identifiant est celui du mot d'origine. */
  choix?: { id: string; texte: string }[]
}

export interface ResultatRevision {
  reussie: boolean
  qualite: number
  niveau_avant: number
  niveau_apres: number
  bonne_reponse: { mot: string; definition: string; exemple: string | null }
  mot: MotVocabulaire
}

export interface RevisionPassee {
  id: string
  type_exercice: TypeExercice
  qualite: number
  reussie: boolean
  niveau_avant: number
  niveau_apres: number
  revisee_le: string
  mot: { id: string; mot: string; supprime: boolean } | null
}

export interface HistoriqueVocabulaire extends Pagination<RevisionPassee> {
  resume: {
    revisions_7_jours: number
    reussies_7_jours: number
    mots_maitrises: number
    appris_recemment: MotVocabulaire[]
  }
}

// --- Module 7 : publications, commentaires, réactions, favoris, signalements ---

export type TypePublication =
  'progression' | 'avis' | 'note' | 'citation' | 'recommandation' | 'decouverte' | 'discussion'
export type StatutPublication = 'en_attente' | 'publiee' | 'masquee'
export type TypeReaction = 'jaime' | 'inspirant' | 'utile' | 'bravo'
export type MotifSignalement = 'spam' | 'harcelement' | 'inapproprie' | 'droits_auteur' | 'autre'

export interface Reactions {
  total: number
  par_type: Partial<Record<TypeReaction, number>>
  mienne: TypeReaction | null
}

export interface Publication {
  id: string
  type: TypePublication
  /** Markdown restreint. */
  contenu: string
  statut: StatutPublication
  epinglee: boolean
  /** Avis : de 1 à 5. */
  appreciation: number | null
  /** Instantané pris au moment du partage. */
  progression: { page: number; total: number | null; pourcentage: number | null } | null
  livre: { id: string; titre: string; auteurs: string[]; couverture_url: string | null } | null
  note: { id: string; titre: string | null; contenu: string; page: number | null } | null
  citation: { id: string; texte: string; attribution: string; page: number | null } | null
  /** null : ancien membre de la communauté. */
  auteur: ProfilPublic | null
  est_auteur: boolean
  reactions: Reactions
  nombre_commentaires: number
  en_favori: boolean
  /** Pour l'auteur et les modérateurs, quand la publication n'est pas publiée. */
  moderation: { motif: string | null; le: string | null } | null
  /** Liste des favoris : espace de la publication (null : espace public). */
  communaute: { slug: string; nom: string } | null
  actions: {
    modifier: boolean
    supprimer: boolean
    moderer: boolean
    epingler: boolean
    interagir: boolean
    signaler: boolean
  }
  cree_le: string
  modifie: boolean
}

export interface Commentaire {
  id: string
  parent_id: string | null
  /** null : masqué par la modération. */
  contenu: string | null
  statut: 'publie' | 'masque'
  auteur: ProfilPublic | null
  est_auteur: boolean
  reactions: Reactions
  actions: {
    modifier: boolean
    supprimer: boolean
    moderer: boolean
    interagir: boolean
    signaler: boolean
  }
  reponses?: Commentaire[]
  cree_le: string
  modifie: boolean
}

export interface ContenuSignale {
  /** Identifiant d'un des signalements : la décision vaut pour tout le contenu. */
  id: string
  nombre: number
  premier_le: string
  motifs: { motif: MotifSignalement; libelle: string; details: string | null; le: string }[]
  cible: {
    type: 'publication' | 'commentaire'
    id: string
    existe: boolean
    publication_id: string | null
    extrait: string | null
    statut: string | null
    auteur: ProfilPublic | null
  }
}

export type TypeNotification =
  | 'invitation'
  | 'demande_adhesion'
  | 'demande_acceptee'
  | 'commentaire'
  | 'reponse'
  | 'reaction'
  | 'rappel_objectif'

export interface DonneesNotification {
  communaute_id?: string | null
  communaute?: { slug: string; nom: string } | null
  publication_id?: string
  commentaire_id?: string
  /** Début de la publication concernée (celle du destinataire, en général). */
  extrait?: string
  invitation_id?: string
  objectif_id?: string
  type?: TypeObjectif
  periode?: PeriodeObjectif
  valeur?: number
  cible?: number
  reste?: number
  jours_restants?: number
  /** Derniers acteurs (3 au plus), du plus récent au plus ancien. */
  acteurs: string[]
  /** Nombre d'évènements regroupés dans cette notification. */
  nombre: number
}

export interface NotificationLectio {
  id: string
  type: TypeNotification
  lue: boolean
  cree_le: string
  donnees: DonneesNotification
}

export interface InvitationRecue {
  id: string
  communaute: { slug: string; nom: string; description: string | null; nombre_membres: number }
  invite_par: string | null
  expire_le: string | null
  cree_le: string
}
