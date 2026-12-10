import { Link } from 'react-router'

/** Page affichée pour toute URL inconnue. */
export function PageIntrouvable() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="titre-display text-6xl font-semibold text-accent">404</p>
      <h1 className="mt-4 titre-display text-2xl font-semibold">Cette page s’est égarée</h1>
      <p className="mt-3 text-encre-douce">
        Comme un marque-page tombé d’un livre, elle n’est plus là où on l’attendait.
      </p>
      <Link
        to="/"
        className="mt-8 rounded-controle bg-encre px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-encre-douce"
      >
        Retour à l’accueil
      </Link>
    </main>
  )
}
