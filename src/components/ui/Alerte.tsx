import { clsx } from 'clsx'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { ReactNode } from 'react'

type Ton = 'info' | 'succes' | 'erreur'

const TONS: Record<Ton, { classes: string; Icone: typeof Info }> = {
  info: { classes: 'border-encre bg-fond-doux text-encre', Icone: Info },
  succes: { classes: 'border-succes bg-succes-pale text-succes', Icone: CircleCheck },
  erreur: { classes: 'border-danger bg-danger-pale text-danger', Icone: CircleAlert },
}

interface AlerteProps {
  ton?: Ton
  titre?: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}

/**
 * Message contextuel. Les erreurs sont annoncées immédiatement (role=alert),
 * les autres poliment (role=status).
 */
export function Alerte({ ton = 'info', titre, children, action, className }: AlerteProps) {
  const { classes, Icone } = TONS[ton]

  return (
    <div
      role={ton === 'erreur' ? 'alert' : 'status'}
      className={clsx('flex flex-wrap items-start gap-3 border-l-2 px-4 py-3', classes, className)}
    >
      <Icone aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={1.8} />
      <div className="min-w-0 flex-1 text-encre">
        {titre && <p className="font-semibold">{titre}</p>}
        {children && <div className={clsx(titre && 'mt-0.5', 'text-encre-douce')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
