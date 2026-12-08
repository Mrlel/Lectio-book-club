import { BookOpen, NotebookPen, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'

interface Pilier {
  icone: LucideIcon
  titre: string
  texte: string
}

const PILIERS: Pilier[] = [
  {
    icone: NotebookPen,
    titre: 'Votre carnet de lecture',
    texte:
      'Consignez chaque séance, vos impressions et les passages qui vous ont marqué, livre après livre.',
  },
  {
    icone: BookOpen,
    titre: 'Un vocabulaire qui grandit',
    texte:
      'Notez les mots rencontrés au fil des pages et révisez-les jusqu’à ce qu’ils deviennent les vôtres.',
  },
  {
    icone: Users,
    titre: 'Des cercles de lecteurs',
    texte:
      'Rejoignez un club ou créez le vôtre : un espace privé pour échanger idées, avis et recommandations.',
  },
]

/** Page d'accueil publique. */
export function AccueilPage() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <Logo />
      </header>

      <main>
        <section className="mx-auto max-w-3xl px-6 pt-16 pb-20 text-center sm:pt-24">
          <p className="mb-5 text-sm font-medium tracking-[0.2em] text-brique uppercase">
            Carnets de lecture partagés
          </p>
          <h1 className="font-serif text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            Lire, noter, retenir — et en parler.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-pretty text-encre-douce">
            Lectio accompagne vos lectures : une bibliothèque personnelle, un carnet pour vos
            réflexions, un dictionnaire qui s’enrichit et des communautés de passionnés. Gratuit,
            pour tout le monde.
          </p>
        </section>

        <section
          aria-labelledby="titre-piliers"
          className="border-t border-ligne bg-papier-fonce/60"
        >
          <h2 id="titre-piliers" className="sr-only">
            Ce que propose Lectio
          </h2>
          <ul className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:grid-cols-3">
            {PILIERS.map(({ icone: Icone, titre, texte }) => (
              <li key={titre}>
                <Icone className="mb-4 size-6 text-brique" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="font-serif text-lg font-semibold">{titre}</h3>
                <p className="mt-2 leading-relaxed text-encre-douce">{texte}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-6 py-10 text-sm text-encre-pale">
        Lectio — plateforme libre et gratuite pour les passionnés de lecture.
      </footer>
    </div>
  )
}
