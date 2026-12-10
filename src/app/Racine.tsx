import { Outlet } from 'react-router'
import { Toasts } from '@/components/ui/Toasts'

/** Racine de toutes les pages : la page demandée, et la pile des messages éphémères. */
export function Racine() {
  return (
    <>
      <Outlet />
      <Toasts />
    </>
  )
}
