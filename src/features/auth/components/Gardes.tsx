import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { ChargementBloc } from '@/components/ui/Chargement'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { SqueletteApplication } from '@/components/ui/Squelette'
import { cheminRetourSur } from '@/lib/formulaires'
import { CLE_INVITATION } from '@/features/communautes/codeInvitation'
import { useUtilisateur } from '../session'

/** Réserve les routes enfants aux utilisateurs connectés. */
export function GardeAuthentifie() {
  const { data: utilisateur, isPending, isError, error, refetch } = useUtilisateur()
  const { pathname, search, hash } = useLocation()

  if (isPending) {
    return <SqueletteApplication />
  }

  if (isError) {
    return (
      <main className="mx-auto max-w-lg p-6">
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      </main>
    )
  }

  if (!utilisateur) {
    const retour = encodeURIComponent(pathname + search)
    // Lien d'invitation « /rejoindre#CODE » : le code (après le #) est mis de côté
    // pour la session plutôt que glissé dans l'adresse de retour.
    if (pathname === '/rejoindre' && hash.length > 1)
      sessionStorage.setItem(CLE_INVITATION, hash.slice(1))

    return <Navigate to={`/connexion?retour=${retour}`} replace />
  }

  return <Outlet />
}

/** Pages réservées aux visiteurs (connexion, inscription…) : un connecté est redirigé. */
export function GardeInvite() {
  const { data: utilisateur, isPending } = useUtilisateur()
  const [parametres] = useSearchParams()

  if (isPending) {
    return <ChargementBloc />
  }

  if (utilisateur) {
    return <Navigate to={cheminRetourSur(parametres.get('retour'))} replace />
  }

  return <Outlet />
}
