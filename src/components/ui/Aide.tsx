import { clsx } from 'clsx'
import { Info, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useApparition } from '@/lib/useApparition'

/**
 * Icône « i » qui déplie une explication dans une bulle. Se ferme avec
 * Échap, un clic ailleurs ou le bouton de fermeture ; le focus revient sur
 * l'icône. Sur mobile, la bulle occupe la largeur de l'écran.
 */
export function Aide({
  libelle,
  titre,
  children,
}: {
  libelle: string
  titre: string
  children: ReactNode
}) {
  const [ouverte, setOuverte] = useState(false)
  const { monte, sortant } = useApparition(ouverte)
  const conteneur = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const id = useId()
  const idTitre = useId()

  useEffect(() => {
    if (!ouverte) return
    const clavier = (evenement: KeyboardEvent) => {
      if (evenement.key !== 'Escape') return
      setOuverte(false)
      bouton.current?.focus()
    }
    const clic = (evenement: PointerEvent) => {
      if (!conteneur.current?.contains(evenement.target as Node)) setOuverte(false)
    }
    document.addEventListener('keydown', clavier)
    document.addEventListener('pointerdown', clic)

    return () => {
      document.removeEventListener('keydown', clavier)
      document.removeEventListener('pointerdown', clic)
    }
  }, [ouverte])

  return (
    <div ref={conteneur} className="relative inline-flex align-middle">
      <button
        ref={bouton}
        type="button"
        aria-label={libelle}
        aria-expanded={ouverte}
        aria-controls={id}
        onClick={() => setOuverte((valeur) => !valeur)}
        className={clsx(
          'inline-flex size-11 items-center justify-center rounded-full transition-colors',
          ouverte
            ? 'bg-accent/10 text-accent'
            : 'text-encre-douce hover:bg-fond-doux hover:text-accent',
        )}
      >
        <Info aria-hidden="true" className="size-5.5" strokeWidth={1.7} />
      </button>
      {monte && (
        <section
          id={id}
          aria-labelledby={idTitre}
          data-sortant={sortant || undefined}
          aria-hidden={sortant || undefined}
          inert={sortant}
          className="panneau-flottant absolute top-full left-0 z-30 mt-2 w-[min(440px,calc(100vw-32px))] overflow-hidden text-left font-sans text-[15px] leading-relaxed font-normal tracking-normal text-encre max-sm:fixed max-sm:inset-x-4 max-sm:top-24 max-sm:w-auto"
        >
          <header className="flex items-center gap-3 border-b border-ligne bg-fond-doux px-5 py-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
              <Info aria-hidden="true" className="size-4.5" strokeWidth={1.8} />
            </span>
            <h2 id={idTitre} className="min-w-0 flex-1 text-base font-semibold">
              {titre}
            </h2>
            <button
              type="button"
              aria-label="Fermer l’explication"
              onClick={() => {
                setOuverte(false)
                bouton.current?.focus()
              }}
              className="-mr-2 inline-flex size-9 items-center justify-center rounded-full text-encre-douce transition-colors hover:bg-fond hover:text-encre"
            >
              <X aria-hidden="true" className="size-4.5" />
            </button>
          </header>
          <div className="flex flex-col gap-3 px-5 py-4 [&_a]:font-semibold [&_strong]:font-semibold">
            {children}
          </div>
        </section>
      )}
    </div>
  )
}
