import { useEffect, useRef } from 'react'
import { toast } from '@/lib/toast'
import { useCompteurNotifications } from './api'

/**
 * Annonce en toast les notifications arrivées depuis le dernier relevé du
 * compteur (interrogé chaque minute). Rien au premier chargement : seules
 * les nouveautés sont signalées. À appeler une seule fois (coque).
 */
export function useAlerteNotifications() {
  const { data: nombre } = useCompteurNotifications()
  const precedent = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (nombre === undefined) return
    const avant = precedent.current
    precedent.current = nombre
    if (avant === undefined || nombre <= avant) return

    const nouvelles = nombre - avant
    toast.info(nouvelles > 1 ? `${nouvelles} nouvelles notifications` : 'Nouvelle notification', {
      lien: { vers: '/notifications', libelle: 'Voir' },
    })
  }, [nombre])
}
