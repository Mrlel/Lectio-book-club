import { clsx } from 'clsx'
import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'

interface CarteProps extends Omit<ComponentProps<'section'>, 'title'> {
  titre?: ReactNode
  aparte?: ReactNode
  /** Niveau du titre : h2 par défaut. */
  niveau?: 2 | 3
}

/**
 * Section de contenu (maquette éditoriale) : un filet noir, un titre en
 * étiquette et, à droite, une indication facultative. Avec un titre, la
 * section devient une région nommée par celui-ci (navigation au clavier et
 * lecteurs d'écran).
 */
export function Carte({ titre, aparte, niveau = 2, className, children, ...props }: CarteProps) {
  const Titre = niveau === 2 ? 'h2' : 'h3'
  const idTitre = useId()

  return (
    <section
      aria-labelledby={titre ? idTitre : undefined}
      className={clsx(titre || aparte ? 'border-t border-encre pt-2.5' : null, className)}
      {...props}
    >
      {(titre || aparte) && (
        <div className="mb-4.5 flex flex-wrap items-baseline justify-between gap-3">
          {titre && (
            <Titre id={idTitre} className="etiquette text-encre">
              {titre}
            </Titre>
          )}
          {aparte && <div className="etiquette text-encre-douce">{aparte}</div>}
        </div>
      )}
      {children}
    </section>
  )
}
