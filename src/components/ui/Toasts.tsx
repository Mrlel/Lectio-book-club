import { clsx } from 'clsx'
import { Bell, CircleAlert, CircleCheck, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { toast, useToasts } from '@/lib/toast'
import type { Toast } from '@/lib/toast'

/** Durée d'affichage ; une erreur reste plus longtemps, le temps d'être lue. */
const DUREES = { succes: 4500, info: 6000, erreur: 8000 }

const ICONES = { succes: CircleCheck, erreur: CircleAlert, info: Bell }

/**
 * Pile des messages éphémères, en bas de l'écran : au-dessus de la barre
 * d'onglets sur téléphone, en bas à droite sur ordinateur. Annoncée aux
 * lecteurs d'écran (poliment, ou tout de suite pour une erreur).
 */
export function Toasts() {
  const liste = useToasts()

  return (
    <section
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2.5 px-4 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:items-end lg:px-0"
    >
      <ol className="flex w-full max-w-[420px] flex-col gap-2.5" aria-live="polite">
        {liste.map((element) => (
          <ElementToast key={element.id} toast={element} />
        ))}
      </ol>
    </section>
  )
}

function ElementToast({ toast: message }: { toast: Toast }) {
  const [survol, setSurvol] = useState(false)
  const restant = useRef(DUREES[message.ton])
  const element = useRef<HTMLLIElement>(null)

  // Survol ou focus : la disparition attend (écouteurs posés sur l'élément).
  useEffect(() => {
    const cible = element.current
    if (!cible) return
    const suspendre = () => setSurvol(true)
    const reprendre = () => setSurvol(false)
    const evenements = [
      ['pointerenter', suspendre],
      ['pointerleave', reprendre],
      ['focusin', suspendre],
      ['focusout', reprendre],
    ] as const
    evenements.forEach(([nom, rappel]) => cible.addEventListener(nom, rappel))

    return () => evenements.forEach(([nom, rappel]) => cible.removeEventListener(nom, rappel))
  }, [])
  const Icone = ICONES[message.ton]

  // Disparition automatique, suspendue au survol ou au focus (le temps de lire).
  useEffect(() => {
    if (survol) return
    const debut = Date.now()
    const minuterie = window.setTimeout(() => toast.fermer(message.id), restant.current)

    return () => {
      window.clearTimeout(minuterie)
      restant.current -= Date.now() - debut
    }
  }, [survol, message.id])

  return (
    <li
      ref={element}
      role={message.ton === 'erreur' ? 'alert' : 'status'}
      className="toast pointer-events-auto flex items-start gap-3 rounded-xl bg-encre py-3.5 pr-2 pl-4 text-white shadow-[0_18px_40px_-18px_rgb(15_15_16/0.7)]"
    >
      <Icone
        aria-hidden="true"
        className={clsx(
          'mt-0.5 size-5 shrink-0',
          message.ton === 'succes' && 'text-[#7fd39a]',
          message.ton === 'erreur' && 'text-[#ff8a6a]',
          message.ton === 'info' && 'text-accent-pale',
        )}
        strokeWidth={1.8}
      />
      <div className="min-w-0 flex-1 py-px">
        <p className="text-[15px] leading-snug font-medium">{message.texte}</p>
        {message.detail && (
          <p className="mt-0.5 line-clamp-2 text-[13px] text-white/70">{message.detail}</p>
        )}
        {message.lien && (
          <Link
            to={message.lien.vers}
            onClick={() => toast.fermer(message.id)}
            className="mt-1.5 inline-block text-[14px] font-semibold text-accent-pale underline-offset-4 hover:text-white hover:underline"
          >
            {message.lien.libelle}
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={() => toast.fermer(message.id)}
        aria-label="Fermer le message"
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </li>
  )
}
