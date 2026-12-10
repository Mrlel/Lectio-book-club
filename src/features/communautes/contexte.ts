import { useOutletContext } from 'react-router'
import type { Communaute } from '@/types/api'

export interface ContexteCommunaute {
  communaute: Communaute
}

/** Communauté chargée par <EspaceCommunaute>, pour ses pages enfants. */
export function useCommunauteCourante(): Communaute {
  return useOutletContext<ContexteCommunaute>().communaute
}
