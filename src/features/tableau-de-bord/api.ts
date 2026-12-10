import { useQuery } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type { Enveloppe, Resume } from '@/types/api'

/** Chiffres de l'écran « Aujourd'hui », calculés sur mes seules données. */
export function useResume() {
  return useQuery({
    queryKey: ['resume'],
    queryFn: async () => (await http.get<Enveloppe<Resume>>('/my-summary')).data.data,
  })
}
