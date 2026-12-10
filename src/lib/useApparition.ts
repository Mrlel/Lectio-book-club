import { useEffect, useState } from 'react'

/**
 * Garde un élément affiché le temps de son animation de sortie.
 * `monte` : l'élément est dans la page ; `sortant` : il s'efface (à rendre
 * inerte et masqué des technologies d'assistance).
 */
export function useApparition(ouvert: boolean, dureeSortie = 130) {
  const [monte, setMonte] = useState(ouvert)

  // Ouverture : l'élément apparaît au même rendu.
  if (ouvert && !monte) setMonte(true)

  useEffect(() => {
    if (ouvert || !monte) return
    const minuteur = window.setTimeout(() => setMonte(false), dureeSortie)

    return () => window.clearTimeout(minuteur)
  }, [ouvert, monte, dureeSortie])

  return { monte, sortant: monte && !ouvert }
}
