import { clsx } from 'clsx'
import type { CSSProperties, ReactNode } from 'react'

/*
 * Squelettes de chargement : la page prend sa forme définitive avant
 * l'arrivée des données, pour un passage d'une page à l'autre sans saut.
 * Ils n'apparaissent qu'après un court délai (CSS) : un chargement rapide
 * ne fait rien clignoter. Décoratifs : seul le libellé est annoncé.
 */

/** Une forme grise (os du squelette). */
export function Os({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={clsx('squelette block', className)} style={style} />
}

/** Zone en chargement, annoncée une fois aux lecteurs d'écran. */
export function ZoneSquelette({
  libelle = 'Chargement…',
  className,
  children,
}: {
  libelle?: string
  className?: string
  children: ReactNode
}) {
  return (
    <output aria-live="polite" className={clsx('squelette-zone block', className)}>
      <span className="sr-only">{libelle}</span>
      <span aria-hidden="true" className="contents">
        {children}
      </span>
    </output>
  )
}

/** Largeurs variées et stables : un squelette régulier paraît artificiel. */
const LARGEURS = ['72%', '54%', '86%', '63%', '78%', '47%', '68%', '58%']
const largeur = (index: number) => LARGEURS[index % LARGEURS.length]

/** Lignes de texte. */
export function OsTexte({ lignes = 3, className }: { lignes?: number; className?: string }) {
  return (
    <span className={clsx('flex flex-col gap-2.5', className)}>
      {Array.from({ length: lignes }, (_, index) => (
        <Os
          key={index}
          className="h-3.5"
          style={{ width: index === lignes - 1 ? '45%' : largeur(index + 2) }}
        />
      ))}
    </span>
  )
}

/** En-tête de page : étiquette, grand titre, sous-titre. */
export function OsEnTete({ action = true }: { action?: boolean }) {
  return (
    <span className="flex flex-wrap items-end justify-between gap-6 border-b border-ligne pb-7">
      <span className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5">
        <Os className="h-3 w-24" />
        <Os className="h-11 w-[min(420px,80%)] sm:h-14" />
        <Os className="h-4 w-[min(360px,70%)]" />
      </span>
      {action && <Os className="h-12 w-44" />}
    </span>
  )
}

/** Grille de livres (bibliothèque). */
export function SqueletteGrilleLivres({ nombre = 10 }: { nombre?: number }) {
  return (
    <ZoneSquelette libelle="Chargement des livres…">
      <span className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-7 gap-y-11 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
        {Array.from({ length: nombre }, (_, index) => (
          <span key={index} className="flex flex-col gap-2.5">
            <Os className="h-4.5" style={{ width: largeur(index) }} />
            <Os className="h-3.5 w-2/5" />
            <Os className="mt-1 h-[3px] w-full" />
            <Os className="h-5 w-20" />
          </span>
        ))}
      </span>
    </ZoneSquelette>
  )
}

/** Liste de lignes séparées par des filets (notes, séances, mots, membres…). */
export function SqueletteListe({
  nombre = 5,
  libelle,
  avecVignette = false,
}: {
  nombre?: number
  libelle?: string
  avecVignette?: boolean
}) {
  return (
    <ZoneSquelette libelle={libelle}>
      <span className="flex flex-col">
        {Array.from({ length: nombre }, (_, index) => (
          <span
            key={index}
            className="flex items-start gap-4 border-b border-ligne py-5 first:pt-0"
          >
            {avecVignette && <Os className="size-10 shrink-0" />}
            <span className="flex min-w-0 flex-1 flex-col gap-2.5">
              <Os className="h-3 w-28" />
              <Os className="h-4.5" style={{ width: largeur(index) }} />
              <Os className="h-3.5" style={{ width: largeur(index + 3) }} />
            </span>
          </span>
        ))}
      </span>
    </ZoneSquelette>
  )
}

/** Grille de cartes (carnets, cercles). */
export function SqueletteCartes({ nombre = 6, libelle }: { nombre?: number; libelle?: string }) {
  return (
    <ZoneSquelette libelle={libelle}>
      <span className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: nombre }, (_, index) => (
          <span key={index} className="flex flex-col gap-3.5 border-t-2 border-ligne pt-5">
            <Os className="h-3 w-20" />
            <Os className="h-6" style={{ width: largeur(index) }} />
            <OsTexte lignes={2} />
          </span>
        ))}
      </span>
    </ZoneSquelette>
  )
}

/** Formulaire : libellés et champs encadrés. */
export function SqueletteFormulaire({
  champs = 4,
  libelle,
}: {
  champs?: number
  libelle?: string
}) {
  return (
    <ZoneSquelette libelle={libelle} className="max-w-3xl">
      <span className="flex flex-col gap-6">
        {Array.from({ length: champs }, (_, index) => (
          <span key={index} className="flex flex-col gap-2">
            <Os className="h-3.5" style={{ width: index % 2 ? '7rem' : '9rem' }} />
            <Os className={index === champs - 1 ? 'h-28' : 'h-12'} />
          </span>
        ))}
        <Os className="h-12 w-40 self-end" />
      </span>
    </ZoneSquelette>
  )
}

/** Page avec en-tête puis contenu. */
export function SquelettePage({ children, libelle }: { children?: ReactNode; libelle?: string }) {
  return (
    <ZoneSquelette libelle={libelle}>
      <span className="flex flex-col gap-9">
        <OsEnTete />
        {children ?? <SqueletteListeNue />}
      </span>
    </ZoneSquelette>
  )
}

function SqueletteListeNue() {
  return (
    <span className="flex flex-col gap-5">
      {Array.from({ length: 4 }, (_, index) => (
        <span key={index} className="flex flex-col gap-2.5 border-b border-ligne pb-5">
          <Os className="h-4.5" style={{ width: largeur(index) }} />
          <Os className="h-3.5" style={{ width: largeur(index + 4) }} />
        </span>
      ))}
    </span>
  )
}

/** Fiche d'un livre : couverture, grand titre, informations, onglets. */
export function SqueletteFiche() {
  return (
    <ZoneSquelette libelle="Chargement du livre…">
      <span className="flex flex-col gap-9">
        <Os className="h-3 w-24" />
        <span className="flex flex-wrap items-end gap-x-14 gap-y-8">
          <Os className="aspect-[2/3] w-[150px]" />
          <span className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
            <Os className="h-6 w-24" />
            <Os className="h-12 w-[min(520px,90%)] sm:h-16" />
            <Os className="h-5 w-48" />
          </span>
          <span className="grid flex-[1_1_300px] grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} className="flex flex-col gap-2">
                <Os className="h-3 w-14" />
                <Os className="h-4 w-20" />
              </span>
            ))}
          </span>
        </span>
        <span className="flex gap-2.5">
          <Os className="h-12 w-44" />
          <Os className="h-12 w-40" />
        </span>
        <span className="flex gap-7 border-b border-ligne pb-3">
          {[64, 76, 68, 96].map((l) => (
            <Os key={l} className="h-4" style={{ width: l }} />
          ))}
        </span>
        <SqueletteListeNue />
      </span>
    </ZoneSquelette>
  )
}

/** « Aujourd'hui » : la rangée de chiffres. */
export function SqueletteChiffres() {
  return (
    <ZoneSquelette libelle="Chargement de votre journée…">
      <span className="grid grid-cols-2 gap-6 border-t border-ligne pt-5 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <span key={index} className="flex flex-col gap-3">
            <Os className="h-3 w-20" />
            <Os className="h-10 w-16" />
          </span>
        ))}
      </span>
    </ZoneSquelette>
  )
}

/** Livre en cours : couverture et progression. */
export function SqueletteLivreEnCours() {
  return (
    <ZoneSquelette libelle="Chargement des lectures en cours…">
      <span className="flex gap-6">
        <Os className="aspect-[2/3] w-24 shrink-0" />
        <span className="flex flex-1 flex-col gap-3.5">
          <Os className="h-7 w-4/5" />
          <Os className="h-4 w-2/5" />
          <Os className="mt-2 h-[3px] w-full" />
          <Os className="h-11 w-40" />
        </span>
      </span>
    </ZoneSquelette>
  )
}

/** L'application entière, pendant la vérification de la session. */
export function SqueletteApplication() {
  return (
    <ZoneSquelette libelle="Ouverture de Lectorum…">
      <span className="flex min-h-dvh flex-col lg:flex-row">
        <span className="hidden w-[264px] shrink-0 flex-col gap-8.5 border-r border-ligne py-8 pr-7 pl-8 lg:flex">
          <Os className="h-7 w-28" />
          <span className="flex flex-col gap-4">
            {[96, 116, 82, 70, 104, 76].map((l) => (
              <span key={l} className="flex items-center gap-3.5">
                <Os className="size-[18px]" />
                <Os className="h-4" style={{ width: l }} />
              </span>
            ))}
          </span>
        </span>
        <span className="flex h-15 items-center border-b border-ligne px-5 lg:hidden">
          <Os className="h-6 w-24" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-10 px-5 py-7 sm:px-8 lg:px-14 lg:pt-10">
          <OsEnTete />
          <SqueletteListeNue />
        </span>
      </span>
    </ZoneSquelette>
  )
}

/** Exercice de révision (carte noire). */
export function SqueletteExercice() {
  return (
    <ZoneSquelette libelle="Préparation des exercices…">
      <span className="flex min-h-80 flex-col gap-5 bg-encre p-8">
        <Os className="squelette-sombre h-3 w-32" />
        <Os className="squelette-sombre h-12 w-3/5" />
        <Os className="squelette-sombre h-4 w-4/5" />
        <Os className="squelette-sombre mt-auto h-12 w-40" />
      </span>
    </ZoneSquelette>
  )
}

/** Livre ouvert (lecteur PDF). */
export function SqueletteLivreOuvert() {
  return (
    <ZoneSquelette libelle="Ouverture du livre…" className="h-dvh bg-fond-doux p-4 sm:p-6">
      <span className="flex h-full flex-col gap-4">
        <span className="flex items-center gap-3">
          <Os className="size-9" />
          <Os className="h-5 w-56" />
        </span>
        <span className="flex flex-1 items-center justify-center gap-0.5">
          <Os className="aspect-[2/3] h-[70vh] max-h-full max-w-[42vw] bg-white" />
          <Os className="hidden aspect-[2/3] h-[70vh] max-h-full max-w-[42vw] bg-white md:block" />
        </span>
      </span>
    </ZoneSquelette>
  )
}
