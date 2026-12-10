import { Outlet, Link } from 'react-router'
import { Logo } from '@/components/ui/Logo'

/**
 * Mise en page des écrans d'authentification (maquette « Connexion ») :
 * panneau éditorial à gauche, formulaire à droite. Le panneau disparaît
 * sur petit écran pour laisser toute la place au formulaire.
 */
export function MiseEnPageAuth() {
  return (
    <div className="flex min-h-dvh flex-wrap">
      <aside className="hidden flex-[1_1_520px] flex-col justify-between gap-12 bg-fond-doux p-12 lg:flex">
        <Link
          to="/"
          aria-label="Lectorum, retour à l’accueil"
          className="self-start hover:text-encre"
        >
          <Logo className="text-[32px]" />
        </Link>
        <p className="titre-display text-[72px] leading-[0.98] tracking-[-0.055em]">
          Une page tournée,
          <br />
          <span className="bg-surligneur px-1.5">une idée gardée.</span>
        </p>
        <p className="etiquette text-encre-douce">Gratuit · sans publicité · sans abonnement</p>
      </aside>

      <main className="flex flex-[1_1_480px] flex-col items-center justify-center px-8 py-12 transition-page">
        <Link
          to="/"
          aria-label="Lectorum, retour à l’accueil"
          className="mb-10 hover:text-encre lg:hidden"
        >
          <Logo />
        </Link>
        <div className="w-full max-w-[400px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
