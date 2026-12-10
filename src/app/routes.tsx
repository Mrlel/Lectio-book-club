import { Navigate, type RouteObject } from 'react-router'
import { Racine } from './Racine'
import { CoqueApplication } from '@/components/layout/CoqueApplication'
import { AccueilPage } from '@/features/accueil/pages/AccueilPage'
import { GardeAuthentifie, GardeInvite } from '@/features/auth/components/Gardes'
import { MiseEnPageAuth } from '@/features/auth/components/MiseEnPageAuth'
import { ConnexionPage } from '@/features/auth/pages/ConnexionPage'
import { InscriptionPage } from '@/features/auth/pages/InscriptionPage'
import { MotDePasseOubliePage } from '@/features/auth/pages/MotDePasseOubliePage'
import { ReinitialisationPage } from '@/features/auth/pages/ReinitialisationPage'
import { VerificationEmailPage } from '@/features/auth/pages/VerificationEmailPage'
import { AjouterLivrePage } from '@/features/bibliotheque/pages/AjouterLivrePage'
import { BibliothequePage } from '@/features/bibliotheque/pages/BibliothequePage'
import { FicheLivrePage } from '@/features/bibliotheque/pages/FicheLivrePage'
import { ModifierFichePage } from '@/features/bibliotheque/pages/ModifierFichePage'
import { ModifierSeancePage } from '@/features/seances/pages/ModifierSeancePage'
import { NouvelleSeancePage } from '@/features/seances/pages/NouvelleSeancePage'
import { NotesCommunautePage } from '@/features/communautes/pages/NotesCommunautePage'
import { ModifierCitationPage, ModifierNotePage } from '@/features/notes/pages/ModifierNotePage'
import { NotesPage } from '@/features/notes/pages/NotesPage'
import { NouvelleNotePage } from '@/features/notes/pages/NouvelleNotePage'
import { ModifierMotPage } from '@/features/vocabulaire/pages/ModifierMotPage'
import { NouveauMotPage } from '@/features/vocabulaire/pages/NouveauMotPage'
import { RevisionPage } from '@/features/vocabulaire/pages/RevisionPage'
import { VocabulairePage } from '@/features/vocabulaire/pages/VocabulairePage'
import { CarnetPage } from '@/features/carnets/pages/CarnetPage'
import { CarnetsPage } from '@/features/carnets/pages/CarnetsPage'
import { CarnetsCommunautePage } from '@/features/communautes/pages/CarnetsCommunautePage'
import { AccueilCommunautePage } from '@/features/communautes/pages/AccueilCommunautePage'
import { CommunautesPage } from '@/features/communautes/pages/CommunautesPage'
import { CreerCommunautePage } from '@/features/communautes/pages/CreerCommunautePage'
import { EspaceCommunaute } from '@/features/communautes/pages/EspaceCommunaute'
import { DemandesPage } from '@/features/communautes/pages/DemandesPage'
import { InvitationsPage } from '@/features/communautes/pages/InvitationsPage'
import { MembresPage } from '@/features/communautes/pages/MembresPage'
import { ModerationPage } from '@/features/communautes/pages/ModerationPage'
import { RejoindrePage } from '@/features/communautes/pages/RejoindrePage'
import { ObjectifPage } from '@/features/objectifs/pages/ObjectifPage'
import { ObjectifsPage } from '@/features/objectifs/pages/ObjectifsPage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { FavorisPage } from '@/features/publications/pages/FavorisPage'
import { StatistiquesPage } from '@/features/statistiques/StatistiquesPage'
import { FilPublicPage } from '@/features/publications/pages/FilPublicPage'
import { PublicationPage } from '@/features/publications/pages/PublicationPage'
import { ParametresCommunautePage } from '@/features/communautes/pages/ParametresCommunautePage'
import { ProfilPage } from '@/features/profil/ProfilPage'
import { TableauDeBordPage } from '@/features/tableau-de-bord/TableauDeBordPage'
import { ErreurRoute } from './pages/ErreurRoute'
import { PageIntrouvable } from './pages/PageIntrouvable'

/**
 * Définition des routes de l'application (chemins en français).
 * Exportée séparément du routeur pour être réutilisée dans les tests
 * avec un routeur en mémoire.
 */
export const routes: RouteObject[] = [
  {
    element: <Racine />,
    errorElement: <ErreurRoute />,
    children: [
      { index: true, element: <AccueilPage /> },

      // Visiteurs uniquement
      {
        element: <GardeInvite />,
        children: [
          {
            element: <MiseEnPageAuth />,
            children: [
              { path: 'connexion', element: <ConnexionPage /> },
              { path: 'inscription', element: <InscriptionPage /> },
              { path: 'mot-de-passe-oublie', element: <MotDePasseOubliePage /> },
              { path: 'reinitialiser-mot-de-passe', element: <ReinitialisationPage /> },
            ],
          },
        ],
      },

      // Utilisateurs connectés
      {
        element: <GardeAuthentifie />,
        children: [
          {
            // Lecteur immersif, hors de la coque ; PDF.js n'est chargé qu'ici.
            path: 'bibliotheque/:id/lire',
            lazy: async () => ({
              Component: (await import('@/features/lecteur/pages/LecteurPage')).LecteurPage,
            }),
          },
          {
            element: <CoqueApplication />,
            children: [
              { path: 'tableau-de-bord', element: <TableauDeBordPage /> },
              { path: 'verifier-email', element: <VerificationEmailPage /> },
              { path: 'profil', element: <ProfilPage /> },
              { path: 'bibliotheque', element: <BibliothequePage /> },
              { path: 'bibliotheque/ajouter', element: <AjouterLivrePage /> },
              { path: 'bibliotheque/:id', element: <FicheLivrePage /> },
              { path: 'bibliotheque/:id/modifier', element: <ModifierFichePage /> },
              { path: 'carnets', element: <CarnetsPage /> },
              { path: 'carnets/:id', element: <CarnetPage /> },
              { path: 'seances/nouvelle', element: <NouvelleSeancePage /> },
              { path: 'notes', element: <NotesPage /> },
              { path: 'notes/nouvelle', element: <NouvelleNotePage /> },
              { path: 'notes/:id/modifier', element: <ModifierNotePage /> },
              { path: 'citations/:id/modifier', element: <ModifierCitationPage /> },
              { path: 'vocabulaire', element: <VocabulairePage /> },
              { path: 'vocabulaire/nouveau', element: <NouveauMotPage /> },
              { path: 'vocabulaire/revision', element: <RevisionPage /> },
              { path: 'vocabulaire/:id/modifier', element: <ModifierMotPage /> },
              { path: 'seances/:id/modifier', element: <ModifierSeancePage /> },
              { path: 'communautes', element: <CommunautesPage /> },
              { path: 'nouvelle-communaute', element: <CreerCommunautePage /> },
              { path: 'rejoindre', element: <RejoindrePage /> },
              { path: 'fil', element: <FilPublicPage /> },
              { path: 'fil/:id', element: <PublicationPage /> },
              { path: 'favoris', element: <FavorisPage /> },
              { path: 'objectifs', element: <ObjectifsPage /> },
              { path: 'objectifs/:id', element: <ObjectifPage /> },
              { path: 'statistiques', element: <StatistiquesPage /> },
              { path: 'notifications', element: <NotificationsPage /> },
              {
                path: 'communautes/:slug',
                element: <EspaceCommunaute />,
                children: [
                  { index: true, element: <AccueilCommunautePage /> },
                  // Ancienne adresse du fil, devenu l'accueil de la communauté.
                  { path: 'fil', element: <Navigate to=".." relative="path" replace /> },
                  { path: 'publications/:id', element: <PublicationPage /> },
                  { path: 'carnets', element: <CarnetsCommunautePage /> },
                  { path: 'notes', element: <NotesCommunautePage /> },
                  { path: 'membres', element: <MembresPage /> },
                  { path: 'demandes', element: <DemandesPage /> },
                  { path: 'invitations', element: <InvitationsPage /> },
                  { path: 'moderation', element: <ModerationPage /> },
                  { path: 'parametres', element: <ParametresCommunautePage /> },
                ],
              },
            ],
          },
        ],
      },

      { path: '*', element: <PageIntrouvable /> },
    ],
  },
]
