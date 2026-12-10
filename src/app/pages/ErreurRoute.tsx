import { useRouteError } from 'react-router'

/**
 * Filet de sécurité pour les erreurs non gérées pendant le rendu d'une route.
 * Le détail technique est journalisé dans la console, jamais affiché.
 */
export function ErreurRoute() {
  const erreur = useRouteError()

  if (import.meta.env.DEV) {
    console.error(erreur)
  }

  return (
    <main
      role="alert"
      className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center"
    >
      <h1 className="titre-display text-2xl font-semibold">Une erreur est survenue</h1>
      <p className="mt-3 text-encre-douce">
        La page n’a pas pu s’afficher. Rechargez-la ; si le problème persiste, réessayez plus tard.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-8 rounded-controle bg-encre px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-encre-douce"
      >
        Recharger la page
      </button>
    </main>
  )
}
