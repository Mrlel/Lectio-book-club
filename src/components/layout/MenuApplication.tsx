import { clsx } from 'clsx'
import { Bell, Bookmark, ChevronRight, LogOut, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { NAVIGATION } from './navigation'
import { ListeEspaces } from './SelecteurEspace'

/** Rubriques du menu mobile : toute la navigation, plus les favoris et les notifications. */
const RUBRIQUES = [
  ...NAVIGATION,
  { chemin: '/favoris', libelle: 'Favoris', icone: Bookmark },
  { chemin: '/notifications', libelle: 'Notifications', icone: Bell },
]

/**
 * Menu de l'application sur téléphone et tablette : une feuille qui monte du
 * bas de l'écran (profil, espace actif, toutes les rubriques, déconnexion).
 * Fondée sur <dialog> : focus piégé, Échap et voile gérés par le navigateur.
 */
export function MenuApplication({
  ouvert,
  onFermer,
  onDeconnecter,
  deconnexionEnCours,
}: {
  ouvert: boolean
  onFermer: () => void
  onDeconnecter: () => void
  deconnexionEnCours: boolean
}) {
  const utilisateur = useUtilisateurConnecte()
  const dialogue = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialogue.current
    if (!element) return
    if (ouvert && !element.open) {
      if (typeof element.showModal === 'function') element.showModal()
      else element.setAttribute('open', '')
    } else if (!ouvert && element.open) {
      if (typeof element.close === 'function') element.close()
      else element.removeAttribute('open')
    }
  }, [ouvert])

  // Un toucher sur le voile (le <dialog> lui-même, hors de la feuille) la ferme.
  useEffect(() => {
    const element = dialogue.current
    if (!element) return
    const surVoile = (evenement: MouseEvent) => {
      if (evenement.target === element) onFermer()
    }
    element.addEventListener('click', surVoile)

    return () => element.removeEventListener('click', surVoile)
  }, [onFermer])

  return (
    <dialog
      ref={dialogue}
      aria-label="Menu"
      onCancel={(evenement) => {
        evenement.preventDefault()
        onFermer()
      }}
      className="dialogue-anime mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[20px] border-t border-ligne bg-fond p-0 text-encre shadow-flottant backdrop:bg-encre/45 lg:hidden"
    >
      {ouvert && (
        <div className="flex flex-col gap-6 px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-ligne" />
          </div>

          <div className="-mt-3 flex items-center gap-3">
            <Link
              to="/profil"
              onClick={onFermer}
              className="-m-2 flex min-w-0 flex-1 items-center gap-3.5 rounded-xl p-2 text-encre no-underline transition-colors hover:bg-fond-doux hover:text-encre"
            >
              <Avatar nom={utilisateur.nom} photo={utilisateur.photo_url} taille="grande" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[17px] font-semibold">{utilisateur.nom}</span>
                <span className="truncate text-[13px] text-encre-douce">Profil et paramètres</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4.5 text-encre-douce" />
            </Link>
            <button
              type="button"
              onClick={onFermer}
              aria-label="Fermer le menu"
              className="flex size-11 shrink-0 items-center justify-center rounded-full text-encre-douce transition-colors hover:bg-fond-doux hover:text-encre"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          {/* Le sommaire du livre : rubriques numérotées, points de conduite, signet sur la page courante. */}
          <nav aria-label="Sommaire">
            <h2 className="titre-display text-[34px] leading-none">Sommaire</h2>
            <ol className="mt-4 border-t-2 border-encre">
              {RUBRIQUES.map(({ chemin, libelle }, index) => (
                <li key={chemin}>
                  <NavLink
                    to={chemin}
                    onClick={onFermer}
                    className="group relative flex min-h-12 items-baseline gap-3.5 border-b border-ligne py-2.5 pl-1 text-encre no-underline hover:text-accent"
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="signet absolute top-0 right-1 h-5 w-3.5 bg-accent"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={clsx(
                            'w-6 shrink-0 font-mono text-[11px] tracking-[0.06em]',
                            isActive ? 'text-accent' : 'text-encre-douce',
                          )}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={clsx(
                            'text-[19px] tracking-[-0.02em]',
                            isActive ? 'font-semibold' : 'font-medium',
                          )}
                        >
                          {libelle}
                        </span>
                        <span
                          aria-hidden="true"
                          className="mb-1 min-w-6 flex-1 border-b border-dotted border-encre-douce/50"
                        />
                        <ChevronRight
                          aria-hidden="true"
                          className="mr-7 size-4 shrink-0 self-center text-encre-douce transition-transform group-hover:translate-x-0.5"
                        />
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ol>
          </nav>

          <section aria-label="Espaces">
            <h2 className="mb-1.5 etiquette text-encre-douce">Espace</h2>
            <div className="-mx-2">
              <ListeEspaces onChoisir={onFermer} />
            </div>
          </section>

          <button
            type="button"
            onClick={onDeconnecter}
            disabled={deconnexionEnCours}
            className="flex min-h-12 items-center justify-center gap-2.5 rounded-controle border border-ligne font-semibold text-encre-douce transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
          >
            <LogOut aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
            Se déconnecter
          </button>
        </div>
      )}
    </dialog>
  )
}
