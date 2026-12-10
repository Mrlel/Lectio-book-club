import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EtatVideProps {
  icone: LucideIcon
  titre: string
  children?: ReactNode
  actions?: ReactNode
}

/** Message affiché lorsqu'une liste est vide, avec une action pour avancer. */
export function EtatVide({ icone: Icone, titre, children, actions }: EtatVideProps) {
  return (
    <div className="flex flex-col items-start border-t border-ligne py-10">
      <Icone aria-hidden="true" className="size-6 text-accent" strokeWidth={1.6} />
      <p className="mt-4 titre-display text-[28px]">{titre}</p>
      {children && <div className="mt-2 max-w-lg text-encre-douce">{children}</div>}
      {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
    </div>
  )
}
