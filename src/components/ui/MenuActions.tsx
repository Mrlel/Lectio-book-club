import { clsx } from 'clsx'
import { MoreHorizontal } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { useApparition } from '@/lib/useApparition'

export interface ActionMenu {
  libelle: string
  icone: ReactNode
  onChoisir: () => void
  danger?: boolean
  desactivee?: boolean
}

/**
 * Bouton « … » qui ouvre une courte liste d'actions secondaires (gestion,
 * modération) : la carte reste lisible, sur téléphone surtout. Menu ARIA :
 * flèches haut/bas, Échap et clic à l'extérieur le ferment.
 */
export function MenuActions({ libelle, actions }: { libelle: string; actions: ActionMenu[] }) {
  const [ouvert, setOuvert] = useState(false)
  const { monte, sortant } = useApparition(ouvert)
  const conteneur = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const liste = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!ouvert) return
    // Le premier choix reçoit le focus à l'ouverture.
    liste.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
    const clic = (evenement: PointerEvent) => {
      if (!conteneur.current?.contains(evenement.target as Node)) setOuvert(false)
    }
    document.addEventListener('pointerdown', clic)

    return () => document.removeEventListener('pointerdown', clic)
  }, [ouvert])

  if (actions.length === 0) return null

  const fermer = () => {
    setOuvert(false)
    bouton.current?.focus()
  }

  const clavier = (evenement: KeyboardEvent<HTMLDivElement>) => {
    const elements = [
      ...(liste.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ??
        []),
    ]
    const position = elements.indexOf(document.activeElement as HTMLButtonElement)
    if (evenement.key === 'Escape' || evenement.key === 'Tab') {
      if (evenement.key === 'Escape') evenement.preventDefault()
      fermer()
    } else if (evenement.key === 'ArrowDown' || evenement.key === 'ArrowUp') {
      evenement.preventDefault()
      const pas = evenement.key === 'ArrowDown' ? 1 : -1
      elements[(position + pas + elements.length) % elements.length]?.focus()
    }
  }

  return (
    <div ref={conteneur} className="relative">
      <button
        ref={bouton}
        type="button"
        aria-label={libelle}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((valeur) => !valeur)}
        className={clsx(
          'inline-flex size-11 items-center justify-center rounded-full transition-colors',
          ouvert
            ? 'bg-fond-doux text-encre'
            : 'text-encre-douce hover:bg-fond-doux hover:text-encre',
        )}
      >
        <MoreHorizontal aria-hidden="true" className="size-5" />
      </button>
      {monte && (
        <div
          ref={liste}
          id={id}
          role="menu"
          tabIndex={-1}
          aria-label={libelle}
          data-sortant={sortant || undefined}
          aria-hidden={sortant || undefined}
          inert={sortant}
          onKeyDown={clavier}
          style={{ '--origine-panneau': 'top right' } as CSSProperties}
          className="panneau-flottant absolute top-full right-0 z-30 mt-1 flex min-w-52 flex-col p-1.5"
        >
          {actions.map(({ libelle: texte, icone, onChoisir, danger, desactivee }) => (
            <button
              key={texte}
              type="button"
              role="menuitem"
              disabled={desactivee}
              onClick={() => {
                setOuvert(false)
                onChoisir()
              }}
              className={clsx(
                'flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-[15px] font-medium transition-colors disabled:opacity-50 [&_svg]:size-4.5 [&_svg]:shrink-0',
                danger
                  ? 'text-danger hover:bg-danger-pale focus-visible:bg-danger-pale'
                  : 'text-encre hover:bg-fond-doux focus-visible:bg-fond-doux',
              )}
            >
              {icone}
              {texte}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
