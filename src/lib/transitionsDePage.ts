import type { createBrowserRouter } from 'react-router'

type Routeur = ReturnType<typeof createBrowserRouter>
type Destination = Parameters<Routeur['navigate']>[0]

/** Chemin visé par une navigation, résolu depuis la page courante. */
function cheminVise(destination: Destination, actuel: string): string | null {
  if (destination === null || typeof destination === 'number') return null
  const chemin = typeof destination === 'string' ? destination : destination.pathname
  if (!chemin) return actuel

  return new URL(chemin, `http://lectio.local${actuel}`).pathname
}

/**
 * Anime chaque changement de page avec l'API View Transitions (fondu et
 * glissement définis dans index.css). Seuls les changements de chemin sont
 * animés : un filtre ou une recherche (paramètres d'URL) reste instantané.
 * Sans prise en charge par le navigateur, la navigation reste immédiate ;
 * « Précédent » et « Suivant » rejouent la transition du trajet inverse.
 */
export function activerTransitionsDePage(routeur: Routeur): Routeur {
  const naviguer = routeur.navigate.bind(routeur) as (
    destination: Destination,
    options?: Record<string, unknown>,
  ) => Promise<void>

  routeur.navigate = ((destination: Destination, options?: Record<string, unknown>) => {
    const actuel = routeur.state.location.pathname
    const vise = cheminVise(destination, actuel)
    const animer = vise !== null && vise !== actuel

    return naviguer(destination, animer ? { viewTransition: true, ...options } : options)
  }) as Routeur['navigate']

  return routeur
}
