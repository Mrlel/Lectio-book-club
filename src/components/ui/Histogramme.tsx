import { clsx } from 'clsx'
import { useState } from 'react'

export interface PointHistogramme {
  cle: string
  /** Étiquette courte sous la barre (vide : pas d'étiquette). */
  etiquette: string
  /** Libellé complet, pour l'infobulle et le tableau. */
  libelle: string
  valeur: number
  /** Cible de la période : trait pointillé à sa hauteur. */
  cible?: number
}

/**
 * Barres verticales d'une seule série (encre), avec une cible facultative par
 * barre. Infobulle au survol ; un tableau équivalent est lu par les lecteurs d'écran.
 */
export function Histogramme({
  points,
  titre,
  format,
  libelleValeur,
  hauteur = 176,
}: {
  points: PointHistogramme[]
  titre: string
  format: (valeur: number) => string
  libelleValeur: string
  hauteur?: number
}) {
  const [actif, setActif] = useState<number | null>(null)
  const avecCible = points.some((point) => point.cible !== undefined)
  const echelle = Math.max(1, ...points.map((point) => Math.max(point.valeur, point.cible ?? 0)))
  const hauteurRelative = (valeur: number) => `${(valeur / echelle) * 100}%`
  const pointActif = actif === null ? null : points[actif]

  return (
    <figure className="flex flex-col gap-2">
      <div aria-hidden="true" className="relative" style={{ height: hauteur }}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-ligne" />
        <span className="absolute top-1 right-0 font-mono text-[11px] text-encre-douce">
          {format(echelle)}
        </span>
        <div
          className="absolute inset-0 flex items-end gap-0.5 border-b border-encre"
          onMouseLeave={() => setActif(null)}
        >
          {points.map((point, index) => (
            <div
              key={point.cle}
              className="relative flex h-full flex-1 items-end justify-center"
              onMouseEnter={() => setActif(index)}
            >
              <div
                className={clsx(
                  'w-full max-w-3.5 rounded-t-sm transition-colors',
                  actif === index ? 'bg-accent' : 'bg-encre',
                )}
                style={{ height: hauteurRelative(point.valeur) }}
              />
              {point.cible !== undefined && (
                <div
                  className="absolute inset-x-0 border-t-2 border-dotted border-accent"
                  style={{ bottom: hauteurRelative(point.cible) }}
                />
              )}
            </div>
          ))}
        </div>
        {pointActif && actif !== null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 rounded-xs bg-encre px-2.5 py-1.5 text-[13px] whitespace-nowrap text-white shadow-sm"
            style={{
              left: `${((actif + 0.5) / points.length) * 100}%`,
              transform: `translate(${actif < points.length / 4 ? '-15%' : actif > (points.length * 3) / 4 ? '-85%' : '-50%'}, -100%)`,
            }}
          >
            <span className="block text-white/75">{pointActif.libelle}</span>
            <span className="font-semibold">{format(pointActif.valeur)}</span>
            {pointActif.cible !== undefined && (
              <span className="text-white/75"> sur {format(pointActif.cible)}</span>
            )}
          </div>
        )}
      </div>

      <div aria-hidden="true" className="flex gap-0.5">
        {points.map((point) => (
          <span
            key={point.cle}
            className="flex-1 overflow-visible text-center font-mono text-[11px] whitespace-nowrap text-encre-douce"
          >
            {point.etiquette}
          </span>
        ))}
      </div>

      {avecCible && (
        <div aria-hidden="true" className="flex flex-wrap gap-5 text-[13px] text-encre-douce">
          <span className="flex items-center gap-2">
            <span className="h-3 w-2 rounded-t-xs bg-encre" /> {libelleValeur}
          </span>
          <span className="flex items-center gap-2">
            <span className="w-4 border-t-2 border-dotted border-accent" /> Objectif
          </span>
        </div>
      )}

      <figcaption className="sr-only">{titre}</figcaption>
      {/* Le tableau, lu par les lecteurs d’écran, reste dans un conteneur masqué (un tableau ignore la largeur de 1 px). */}
      <div className="sr-only">
        <table>
          <caption>{titre}</caption>
          <thead>
            <tr>
              <th scope="col">Période</th>
              <th scope="col">{libelleValeur}</th>
              {avecCible && <th scope="col">Objectif</th>}
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.cle}>
                <th scope="row">{point.libelle}</th>
                <td>{format(point.valeur)}</td>
                {avecCible && <td>{point.cible === undefined ? '' : format(point.cible)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
