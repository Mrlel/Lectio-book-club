import { useEffect, useState } from 'react'

/** Valeur recopiée après un délai sans changement (recherche pendant la saisie). */
export function useDiffere<T>(valeur: T, delai = 300): T {
  const [differee, setDifferee] = useState(valeur)

  useEffect(() => {
    const minuterie = setTimeout(() => setDifferee(valeur), delai)
    return () => clearTimeout(minuterie)
  }, [valeur, delai])

  return differee
}
