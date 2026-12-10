import { clsx } from 'clsx'
import { Globe, Lock } from 'lucide-react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import type { Visibilite } from '@/types/api'

const OPTIONS: { valeur: Visibilite; titre: string; texte: string; Icone: typeof Globe }[] = [
  {
    valeur: 'privee',
    titre: 'Privée',
    texte: 'Invisible dans la découverte. Seuls les membres voient son contenu.',
    Icone: Lock,
  },
  {
    valeur: 'publique',
    titre: 'Publique',
    texte: 'Présentée dans la découverte ; son contenu reste réservé aux membres.',
    Icone: Globe,
  },
]

/** Choix de la visibilité sous forme de cartes radio. */
export function ChoixVisibilite({
  enregistrement,
  erreur,
}: {
  enregistrement: UseFormRegisterReturn
  erreur?: string | undefined
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-semibold">Visibilité</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {OPTIONS.map(({ valeur, titre, texte, Icone }) => (
          <label
            key={valeur}
            className={clsx(
              'flex cursor-pointer gap-3 rounded-xs border border-ligne-forte p-4 transition-colors hover:border-encre-douce/60',
              'has-checked:border-accent has-checked:bg-accent-pale has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
            )}
          >
            <input type="radio" value={valeur} className="sr-only" {...enregistrement} />
            <Icone
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-accent"
              strokeWidth={1.6}
            />
            <span>
              <span className="block font-semibold">{titre}</span>
              <span className="block text-[13px] text-encre-douce">{texte}</span>
            </span>
          </label>
        ))}
      </div>
      {erreur && <p className="text-[13px] text-danger">{erreur}</p>}
    </fieldset>
  )
}
