import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Bouton } from '@/components/ui/Bouton'

function afficher(millisecondes: number): string {
  const total = Math.floor(millisecondes / 1000)
  const heures = Math.floor(total / 3600)
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const secondes = String(total % 60).padStart(2, '0')

  return heures > 0 ? `${heures}:${minutes}:${secondes}` : `${minutes}:${secondes}`
}

/**
 * Chronomètre de lecture : à chaque pause, la durée écoulée (arrondie à la
 * minute, une au moins) est transmise au formulaire.
 */
export function Chronometre({ onDuree }: { onDuree: (minutes: number) => void }) {
  const [depart, setDepart] = useState<number | null>(null)
  const [cumul, setCumul] = useState(0)
  const [maintenant, setMaintenant] = useState(0)
  const ecoule = cumul + (depart === null ? 0 : Math.max(0, maintenant - depart))

  useEffect(() => {
    if (depart === null) return
    const minuterie = window.setInterval(() => setMaintenant(Date.now()), 1000)

    return () => window.clearInterval(minuterie)
  }, [depart])

  const demarrer = () => {
    const instant = Date.now()
    setDepart(instant)
    setMaintenant(instant)
  }

  const pause = () => {
    if (depart === null) return
    const total = cumul + (Date.now() - depart)
    setCumul(total)
    setDepart(null)
    onDuree(Math.max(1, Math.round(total / 60_000)))
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <p
        role="timer"
        aria-label="Temps de lecture écoulé"
        className="titre-display text-5xl text-accent tabular-nums"
      >
        {afficher(ecoule)}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {depart === null ? (
          <Bouton
            variante={ecoule > 0 ? 'secondaire' : 'primaire'}
            icone={<Play aria-hidden="true" className="size-4.5" />}
            onClick={demarrer}
          >
            {ecoule > 0 ? 'Reprendre' : 'Démarrer'}
          </Bouton>
        ) : (
          <Bouton
            variante="secondaire"
            icone={<Pause aria-hidden="true" className="size-4.5" />}
            onClick={pause}
          >
            Mettre en pause
          </Bouton>
        )}
        {ecoule > 0 && depart === null && (
          <Bouton
            variante="fantome"
            icone={<RotateCcw aria-hidden="true" className="size-4.5" />}
            onClick={() => setCumul(0)}
          >
            Remettre à zéro
          </Bouton>
        )}
      </div>
      <p className="text-[13px] text-encre-douce">
        La durée de la séance se remplit à chaque pause.
      </p>
    </div>
  )
}
