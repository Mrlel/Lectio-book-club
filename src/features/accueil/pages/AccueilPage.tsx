import { BookA, NotebookPen, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { Logo } from '@/components/ui/Logo'
import { useUtilisateur } from '@/features/auth/session'
import { BandeLivres } from '../components/BandeLivres'
import { LIVRES_CELEBRES } from '../livresCelebres'

interface Fonction {
  icone: LucideIcon
  titre: string
  texte: string
}

const FONCTIONS: Fonction[] = [
  {
    icone: NotebookPen,
    titre: 'Tenez votre carnet',
    texte:
      'Séances, notes et ressentis réunis, privés tant que vous ne décidez pas de les partager.',
  },
  {
    icone: BookA,
    titre: 'Cultivez vos mots',
    texte: 'Chaque mot rencontré rejoint votre dictionnaire et revient en révision.',
  },
  {
    icone: Users,
    titre: 'Lisez ensemble',
    texte: 'Créez le cercle de vos amis ou rejoignez un club, chacun dans son espace.',
  },
]

// Les deux bandes se partagent la liste : chacune montre des livres différents.
const MILIEU = Math.ceil(LIVRES_CELEBRES.length / 2)
const BANDE_HAUTE = LIVRES_CELEBRES.slice(0, MILIEU)
const BANDE_BASSE = LIVRES_CELEBRES.slice(MILIEU)

const REQUETE_TELEPHONE = '(max-width: 639px)'

function useTelephone() {
  return useSyncExternalStore(
    (rappel) => {
      if (typeof window.matchMedia !== 'function') return () => undefined
      const requete = window.matchMedia(REQUETE_TELEPHONE)
      requete.addEventListener('change', rappel)

      return () => requete.removeEventListener('change', rappel)
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(REQUETE_TELEPHONE).matches,
    () => false,
  )
}

/**
 * Page d'accueil publique : des livres connus qui défilent, puis les deux
 * portes d'entrée et ce que l'on fait dans Lectorum.
 */
export function AccueilPage() {
  const { data: utilisateur } = useUtilisateur()
  const telephone = useTelephone()

  return (
    <div className="pb-14">
      <header className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 px-6 pt-6 sm:px-8">
        <Logo className="text-[32px]" />
        <nav aria-label="Navigation du site" className="flex flex-wrap items-center gap-5.5">
          {utilisateur ? (
            <BoutonLien to="/tableau-de-bord">Mon tableau de bord</BoutonLien>
          ) : (
            <>
              <Link to="/connexion">Connexion</Link>
              <BoutonLien to="/inscription">Créer un compte</BoutonLien>
            </>
          )}
        </nav>
      </header>

      <main>
        <h1 className="sr-only">
          Lectorum, le carnet de lecture numérique pour noter, apprendre et partager
        </h1>

        <section
          aria-label="Des livres que l’on garde en mémoire"
          className="flex flex-col gap-6 pt-12 pb-10 sm:gap-8 sm:pt-16 sm:pb-14"
        >
          <BandeLivres livres={BANDE_HAUTE} largeur={telephone ? 128 : 188} duree={55} />
          <BandeLivres livres={BANDE_BASSE} largeur={telephone ? 108 : 156} duree={65} inverse />
        </section>

        <div className="mx-auto flex max-w-[1180px] flex-wrap justify-center gap-3 px-6 sm:px-8">
          <BoutonLien to={utilisateur ? '/tableau-de-bord' : '/inscription'}>
            Commencer mon carnet
          </BoutonLien>
          <BoutonLien to="/communautes?onglet=decouvrir" variante="secondaire">
            Découvrir les communautés
          </BoutonLien>
        </div>

        <section
          id="fonctions"
          aria-label="Fonctions"
          className="mx-auto mt-16 flex max-w-[1180px] flex-wrap gap-8 px-6 sm:mt-20 sm:px-8"
        >
          {FONCTIONS.map(({ icone: Icone, titre, texte }) => (
            <div key={titre} className="flex-[1_1_260px] border-t border-ligne-forte pt-5">
              <Icone aria-hidden="true" className="size-6 text-accent" strokeWidth={1.6} />
              <h2 className="mt-3 mb-1.5 titre-display text-2xl font-medium">{titre}</h2>
              <p className="text-encre-douce">{texte}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
