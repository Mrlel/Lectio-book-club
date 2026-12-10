import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

export interface Onglet {
  cle: string
  libelle: ReactNode
  /** Compteur affiché en chasse fixe après le libellé. */
  compte?: number | undefined
  lien: string
  actif: boolean
}

/**
 * Onglets de la maquette : libellés soulignés d'un filet noir quand ils sont
 * actifs. Ce sont des liens (l'onglet est dans l'URL), annoncés comme la page
 * courante.
 */
export function Onglets({
  onglets,
  libelle,
  className,
}: {
  onglets: Onglet[]
  libelle: string
  className?: string
}) {
  return (
    <nav aria-label={libelle} className={clsx('barre-onglets gap-x-7', className)}>
      {onglets.map(({ cle, libelle: texte, compte, lien, actif }) => (
        <Link
          key={cle}
          to={lien}
          replace
          aria-current={actif ? 'page' : undefined}
          className={clsx(
            'flex min-h-11 items-baseline gap-2 border-b-2 pt-2.5 text-base',
            actif
              ? 'border-encre font-semibold text-encre'
              : 'border-transparent font-medium text-encre-douce hover:text-encre',
          )}
        >
          {texte} {compte !== undefined && <span className="font-mono text-[11px]">{compte}</span>}
        </Link>
      ))}
    </nav>
  )
}
