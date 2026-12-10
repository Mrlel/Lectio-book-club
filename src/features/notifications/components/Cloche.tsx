import { clsx } from 'clsx'
import { Bell } from 'lucide-react'
import { NavLink } from 'react-router'
import { useCompteurNotifications } from '../api'

/** Accès aux notifications, avec le nombre de non lues. */
export function Cloche({ className }: { className?: string }) {
  const compteur = useCompteurNotifications()
  const nombre = compteur.data ?? 0

  return (
    <NavLink
      to="/notifications"
      aria-label={
        nombre > 0 ? `Notifications, ${nombre} non lue${nombre > 1 ? 's' : ''}` : 'Notifications'
      }
      className={({ isActive }) =>
        clsx(
          'relative flex size-11 shrink-0 items-center justify-center hover:text-encre',
          isActive ? 'text-accent' : 'text-encre-douce',
          className,
        )
      }
    >
      <Bell aria-hidden="true" className="size-5" strokeWidth={1.6} />
      {nombre > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] leading-none font-semibold text-white"
        >
          {nombre > 99 ? '99+' : nombre}
        </span>
      )}
    </NavLink>
  )
}
