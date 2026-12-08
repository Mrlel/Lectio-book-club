import { clsx } from 'clsx'

interface LogoProps {
  className?: string
}

/** Logotype Lectio : marque-page stylisé et nom en serif. */
export function Logo({ className }: LogoProps) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="fill-encre" />
        <path d="M9 8h4v13h9v3H9z" className="fill-papier" />
        <path d="M20 8h3v10l-1.5-1.2L20 18z" className="fill-brique" />
      </svg>
      <span className="font-serif text-xl font-semibold tracking-tight">Lectio</span>
    </span>
  )
}
