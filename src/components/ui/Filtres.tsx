import { clsx } from 'clsx'
import { Search } from 'lucide-react'
import { useId } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Bouton } from './Bouton'

/** Liste de choix compacte de la maquette : étiquette puis valeur en gras, sur un filet. */
export function Filtre({
  libelle,
  valeur,
  onChange,
  children,
  className,
}: {
  libelle: string
  valeur: string
  onChange: (valeur: string) => void
  children: ReactNode
  className?: string
}) {
  return (
    <label
      className={clsx(
        'flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5',
        className,
      )}
    >
      <span className="etiquette text-encre-douce">{libelle}</span>
      <select
        value={valeur}
        onChange={(evenement) => onChange(evenement.target.value)}
        className="champ champ-compact w-full min-w-0 flex-1 font-medium sm:w-auto sm:max-w-56"
      >
        {children}
      </select>
    </label>
  )
}

/** Champ de recherche sur un filet, avec loupe. */
export function ChampRecherche({
  libelle,
  valeur,
  onSaisie,
  onRechercher,
  placeholder,
  className,
}: {
  libelle: string
  valeur: string
  onSaisie: (valeur: string) => void
  onRechercher?: () => void
  placeholder: string
  className?: string
}) {
  const id = useId()
  const envoyer = (evenement: FormEvent) => {
    evenement.preventDefault()
    onRechercher?.()
  }

  return (
    <search className={className}>
      <form onSubmit={envoyer} className="champ champ-compact flex items-center gap-2.5">
        <label htmlFor={id} className="sr-only">
          {libelle}
        </label>
        <Search aria-hidden="true" className="size-4.5 shrink-0 text-encre-douce" />
        <input
          id={id}
          type="search"
          value={valeur}
          onChange={(evenement) => onSaisie(evenement.target.value)}
          placeholder={placeholder}
          maxLength={100}
          className="min-w-0 flex-1 border-0 bg-transparent text-base text-encre outline-none placeholder:text-encre-douce"
        />
      </form>
    </search>
  )
}

/** Pages précédente / suivante. */
export function Pagination({
  page,
  derniere,
  onPage,
}: {
  page: number
  derniere: number
  onPage: (page: number) => void
}) {
  if (derniere <= 1) return null

  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      <Bouton variante="secondaire" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Précédente
      </Bouton>
      <span className="etiquette text-encre-douce">
        Page {page} sur {derniere}
      </span>
      <Bouton variante="secondaire" disabled={page >= derniere} onClick={() => onPage(page + 1)}>
        Suivante
      </Bouton>
    </nav>
  )
}

/** Filtres exclusifs présentés comme des onglets (boutons à état pressé). */
export function OngletsFiltre<T extends string>({
  legende,
  options,
  valeur,
  onChange,
}: {
  legende: string
  options: { code: T; libelle: string; compte?: number | undefined }[]
  valeur: T
  onChange: (code: T) => void
}) {
  return (
    <fieldset className="barre-onglets gap-x-7">
      <legend className="sr-only">{legende}</legend>
      {options.map(({ code, libelle, compte }) => {
        const actif = code === valeur

        return (
          <button
            key={code || 'tous'}
            type="button"
            aria-pressed={actif}
            onClick={() => onChange(code)}
            className={clsx(
              'flex min-h-11 items-baseline gap-2 border-b-2 pt-2.5 text-base',
              actif
                ? 'border-encre font-semibold text-encre'
                : 'border-transparent font-medium text-encre-douce hover:text-encre',
            )}
          >
            {libelle}{' '}
            {compte !== undefined && <span className="font-mono text-[11px]">{compte}</span>}
          </button>
        )
      })}
    </fieldset>
  )
}
