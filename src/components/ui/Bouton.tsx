import { clsx } from 'clsx'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { Chargement } from './Chargement'

export type VarianteBouton = 'primaire' | 'secondaire' | 'sombre' | 'fantome' | 'danger'

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-controle border px-5.5 font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60'

const VARIANTES: Record<VarianteBouton, string> = {
  primaire:
    'border-accent bg-accent text-white hover:border-accent-fonce hover:bg-accent-fonce hover:text-white',
  secondaire: 'border-encre bg-fond text-encre hover:bg-encre hover:text-white',
  sombre: 'border-encre bg-encre text-white hover:border-accent hover:bg-accent hover:text-white',
  fantome:
    'border-transparent bg-transparent px-2 text-encre-douce underline-offset-4 hover:text-encre hover:underline',
  danger: 'border-danger bg-danger text-white hover:bg-danger/90 hover:text-white',
}

function classesBouton(variante: VarianteBouton = 'primaire', className?: string): string {
  return clsx(BASE, VARIANTES[variante], className)
}

interface BoutonProps extends ComponentProps<'button'> {
  variante?: VarianteBouton
  enCours?: boolean
  icone?: ReactNode
}

/** Bouton d'action. `enCours` le désactive et affiche un indicateur. */
export function Bouton({
  variante = 'primaire',
  enCours = false,
  icone,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: BoutonProps) {
  return (
    <button
      type={type}
      className={classesBouton(variante, className)}
      disabled={disabled || enCours}
      aria-busy={enCours || undefined}
      {...props}
    >
      {enCours ? <Chargement taille="petite" /> : icone}
      {children}
    </button>
  )
}

interface BoutonLienProps extends ComponentProps<typeof Link> {
  variante?: VarianteBouton
  icone?: ReactNode
}

/** Lien présenté comme un bouton (navigation interne). */
export function BoutonLien({
  variante = 'primaire',
  icone,
  className,
  children,
  ...props
}: BoutonLienProps) {
  return (
    <Link className={classesBouton(variante, className)} {...props}>
      {icone}
      {children}
    </Link>
  )
}
