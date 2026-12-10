import { clsx } from 'clsx'
import { LogOut, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from '@/components/ui/Logo'
import { BoutonRenvoyerVerification } from '@/features/auth/components/BoutonRenvoyerVerification'
import { useDeconnexion, useUtilisateurConnecte } from '@/features/auth/session'
import { Cloche } from '@/features/notifications/components/Cloche'
import { useAlerteNotifications } from '@/features/notifications/useAlerteNotifications'
import { MenuApplication } from './MenuApplication'
import { NAVIGATION, NAVIGATION_MOBILE } from './navigation'
import { SelecteurEspace } from './SelecteurEspace'

/**
 * Coque de l'application connectée (maquette « Aujourd'hui ») : barre
 * latérale numérotée sur grand écran, barre d'onglets en bas sur mobile.
 */
export function CoqueApplication() {
  const utilisateur = useUtilisateurConnecte()
  const deconnexion = useDeconnexion()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useAlerteNotifications()
  const [menuOuvert, setMenuOuvert] = useState(false)
  // Une navigation (lien, retour arrière) ferme le menu.
  const [cheminMenu, setCheminMenu] = useState(pathname)
  if (cheminMenu !== pathname) {
    setCheminMenu(pathname)
    setMenuOuvert(false)
  }

  const seDeconnecter = () =>
    deconnexion.mutate(undefined, { onSettled: () => navigate('/connexion', { replace: true }) })

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <a
        href="#contenu"
        className="sr-only z-50 bg-encre px-4 py-2 text-white hover:text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Aller au contenu
      </a>

      {/* Barre latérale (≥ lg) */}
      <nav
        aria-label="Navigation principale"
        className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col gap-8.5 overflow-y-auto border-r border-ligne py-8 pr-7 pl-8 lg:flex"
      >
        <div className="-mr-2 flex items-center justify-between gap-3">
          <Link
            to="/tableau-de-bord"
            aria-label="Lectorum, tableau de bord"
            className="hover:text-encre"
          >
            <Logo />
          </Link>
          <Cloche />
        </div>
        <SelecteurEspace />
        <ul className="flex flex-col gap-0.5">
          {NAVIGATION.map(({ chemin, libelle, icone: Icone }) => (
            <li key={chemin}>
              <NavLink
                to={chemin}
                className={({ isActive }) =>
                  clsx(
                    'group flex min-h-11 items-center gap-3.5 text-base',
                    isActive
                      ? 'font-semibold text-encre'
                      : 'font-medium text-encre-douce hover:text-encre',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icone
                      aria-hidden="true"
                      strokeWidth={isActive ? 2 : 1.6}
                      className={clsx(
                        'size-[18px] shrink-0 transition-colors',
                        isActive ? 'text-accent' : 'text-encre-douce group-hover:text-encre',
                      )}
                    />
                    {libelle}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex items-center gap-3 border-t border-ligne pt-3.5">
          <Link to="/profil" className="flex min-w-0 flex-1 items-center gap-3 hover:text-encre">
            <Avatar nom={utilisateur.nom} photo={utilisateur.photo_url} />
            <span className="min-w-0">
              <span className="block truncate leading-tight font-semibold">{utilisateur.nom}</span>
              <span className="block etiquette text-encre-douce">Profil et paramètres</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={seDeconnecter}
            disabled={deconnexion.isPending}
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className="flex size-11 shrink-0 items-center justify-center text-encre-douce hover:text-accent"
          >
            <LogOut aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
          </button>
        </div>
      </nav>

      {/* En-tête mobile : fixe en haut, translucide ; l'avatar ouvre le menu. */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-ligne bg-fond/90 px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md sm:px-8 lg:hidden">
        <Link
          to="/tableau-de-bord"
          aria-label="Lectorum, tableau de bord"
          className="hover:text-encre"
        >
          <Logo className="text-[23px]" />
        </Link>
        <div className="flex items-center gap-1">
          <Cloche />
          <button
            type="button"
            onClick={() => setMenuOuvert(true)}
            aria-label="Ouvrir le menu"
            aria-haspopup="dialog"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Avatar nom={utilisateur.nom} photo={utilisateur.photo_url} taille="petite" />
          </button>
        </div>
      </header>

      <main
        id="contenu"
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col gap-10 px-5 py-7 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none transition-page sm:px-8 lg:px-14 lg:pt-10 lg:pb-16"
      >
        {!utilisateur.email_verifie && pathname !== '/verifier-email' && (
          <Alerte
            titre="Confirmez votre adresse e-mail"
            action={<BoutonRenvoyerVerification className="min-h-10 px-4 text-sm" />}
          >
            Un lien a été envoyé à {utilisateur.email}. Certaines actions, comme créer une
            communauté, en dépendent.
          </Alerte>
        )}
        <Outlet />
      </main>

      {/*
        Barre d'onglets mobile, typographique : rubriques numérotées comme le
        sommaire d'un livre, la page courante marquée d'un signet vermillon ;
        « Séance » est un marque-page qui dépasse du filet.
      */}
      <nav
        aria-label="Navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-ligne bg-fond pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-[1fr_1fr_1.15fr_1.4fr_1.15fr]">
          {NAVIGATION_MOBILE.map(({ chemin, libelle, principale }, index) =>
            principale ? (
              <NavLink
                key={chemin}
                to={chemin}
                end
                className={({ isActive }) =>
                  clsx(
                    'onglet-marque-page relative mx-1 -mt-3.5 flex min-h-[68px] flex-col items-center justify-center gap-1 pt-1.5 text-white no-underline transition-[background-color,translate] hover:text-white active:translate-y-0.5',
                    isActive ? 'bg-accent-fonce' : 'bg-accent',
                  )
                }
              >
                <Plus aria-hidden="true" className="size-5" strokeWidth={2} />
                <span className="font-mono text-[10.5px] font-medium tracking-[0.08em] uppercase">
                  {libelle}
                </span>
              </NavLink>
            ) : (
              <NavLink key={chemin} to={chemin} className={CLASSE_ONGLET}>
                {({ isActive }) => (
                  <ContenuOnglet
                    actif={isActive}
                    numero={index < 2 ? index + 1 : index}
                    libelle={libelle}
                  />
                )}
              </NavLink>
            ),
          )}
          <button
            type="button"
            onClick={() => setMenuOuvert(true)}
            aria-haspopup="dialog"
            aria-expanded={menuOuvert}
            className={CLASSE_ONGLET}
          >
            <ContenuOnglet
              actif={menuOuvert}
              numero={NAVIGATION_MOBILE.length}
              libelle="Sommaire"
            />
          </button>
        </div>
      </nav>

      <MenuApplication
        ouvert={menuOuvert}
        onFermer={() => setMenuOuvert(false)}
        onDeconnecter={seDeconnecter}
        deconnexionEnCours={deconnexion.isPending}
      />
    </div>
  )
}

const CLASSE_ONGLET =
  'relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 pt-2 text-encre no-underline hover:text-encre'

/** Numéro et libellé d'un onglet ; le signet descend sur l'onglet actif. */
function ContenuOnglet({
  actif,
  numero,
  libelle,
}: {
  actif: boolean
  numero: number
  libelle: string
}) {
  return (
    <>
      {actif && (
        <span
          aria-hidden="true"
          className="signet absolute top-0 left-1/2 h-4.5 w-3 -translate-x-1/2 bg-accent"
        />
      )}
      <span
        aria-hidden="true"
        className={clsx(
          'font-mono text-[10px] tracking-[0.06em]',
          actif ? 'text-accent' : 'text-encre-douce/60',
        )}
      >
        {String(numero).padStart(2, '0')}
      </span>
      <span
        className={clsx(
          'font-mono text-[10.5px] tracking-[0.07em] uppercase',
          actif ? 'font-semibold text-encre' : 'text-encre-douce',
        )}
      >
        {libelle}
      </span>
    </>
  )
}
