import type { ReactNode } from 'react'
import { Bouton } from './Bouton'
import { Alerte } from './Alerte'

interface EnTetePageProps {
  titre: ReactNode
  /** Étiquette au-dessus du titre (rubrique, compteur…). */
  surtitre?: ReactNode
  sousTitre?: ReactNode
  actions?: ReactNode
  /** Icône d'information placée après le titre (voir Aide). */
  aide?: ReactNode
}

/** En-tête de page : étiquette, grand titre serré, chapeau et actions à droite. */
export function EnTetePage({ titre, surtitre, sousTitre, actions, aide }: EnTetePageProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        {surtitre && <p className="mb-3 etiquette text-encre-douce">{surtitre}</p>}
        {aide ? (
          <div className="flex items-center gap-1">
            <h1 className="titre-display text-4xl sm:text-[56px]">{titre}</h1>
            {aide}
          </div>
        ) : (
          <h1 className="titre-display text-4xl sm:text-[56px]">{titre}</h1>
        )}
        {sousTitre && <p className="mt-3 max-w-xl text-lg text-encre-douce">{sousTitre}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  )
}

/** Erreur de chargement d'une section, avec possibilité de réessayer. */
export function ErreurChargement({
  message,
  onReessayer,
}: {
  message: string
  onReessayer?: () => void
}) {
  return (
    <Alerte
      ton="erreur"
      titre="Le chargement a échoué"
      action={
        onReessayer && (
          <Bouton variante="secondaire" onClick={onReessayer} className="min-h-10 px-4 text-sm">
            Réessayer
          </Bouton>
        )
      }
    >
      {message}
    </Alerte>
  )
}
