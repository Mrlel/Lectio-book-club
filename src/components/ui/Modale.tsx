import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

interface ModaleProps {
  ouverte: boolean
  onFermer: () => void
  titre: string
  description?: ReactNode
  children?: ReactNode
  /** Boutons du pied de la modale. */
  actions?: ReactNode
}

/**
 * Boîte de dialogue modale fondée sur <dialog> : le navigateur gère le
 * piège du focus, la touche Échap et l'inertie du reste de la page.
 */
export function Modale({ ouverte, onFermer, titre, description, children, actions }: ModaleProps) {
  const reference = useRef<HTMLDialogElement>(null)
  const idTitre = useId()
  const idDescription = useId()

  useEffect(() => {
    const dialogue = reference.current
    if (!dialogue) return

    if (ouverte && !dialogue.open) {
      if (typeof dialogue.showModal === 'function') dialogue.showModal()
      else dialogue.setAttribute('open', '')
    } else if (!ouverte && dialogue.open) {
      if (typeof dialogue.close === 'function') dialogue.close()
      else dialogue.removeAttribute('open')
    }
  }, [ouverte])

  return (
    <dialog
      ref={reference}
      aria-labelledby={idTitre}
      aria-describedby={description ? idDescription : undefined}
      onCancel={(evenement) => {
        evenement.preventDefault()
        onFermer()
      }}
      className="dialogue-anime m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-ligne bg-fond p-0 text-encre shadow-flottant backdrop:bg-encre/50 max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0"
    >
      {ouverte && (
        <div className="flex flex-col gap-6 p-7 max-sm:px-5 max-sm:pt-3 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Poignée de la feuille, sur téléphone. */}
          <span
            aria-hidden="true"
            className="mx-auto -mb-2 hidden h-1 w-10 rounded-full bg-ligne max-sm:block"
          />
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={idTitre} className="titre-display text-[28px]">
                {titre}
              </h2>
              {description && (
                <div id={idDescription} className="mt-1.5 text-encre-douce">
                  {description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onFermer}
              aria-label="Fermer"
              className="-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center text-encre-douce hover:text-accent"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          {children}
          {actions && (
            <div className="flex flex-wrap justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
              {actions}
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}
