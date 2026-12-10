import { clsx } from 'clsx'
import { CircleAlert } from 'lucide-react'
import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'

/** Champ de saisie (styles dans index.css, « .champ »). */
const CLASSES_SAISIE = 'champ'

/** Libellé d'un champ ou légende d'un groupe : lisible, en encre pleine. */
const CLASSES_LIBELLE = 'text-sm font-semibold text-encre'

interface EnveloppeProps {
  libelle: ReactNode
  erreur?: string | undefined
  aide?: ReactNode
  facultatif?: boolean
  className?: string | undefined
  children: (attributs: {
    id: string
    'aria-invalid'?: true
    'aria-describedby'?: string
  }) => ReactNode
}

/** Associe libellé, aide et message d'erreur à un champ (accessibilité). */
function EnveloppeChamp({
  libelle,
  erreur,
  aide,
  facultatif,
  className,
  children,
}: EnveloppeProps) {
  const id = useId()
  const idAide = `${id}-aide`
  const idErreur = `${id}-erreur`
  const decrit = [aide ? idAide : null, erreur ? idErreur : null].filter(Boolean).join(' ')

  return (
    <div className={clsx('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={CLASSES_LIBELLE}>
        {libelle}
        {facultatif && <span className="font-normal text-encre-douce"> (facultatif)</span>}
      </label>
      {children({
        id,
        ...(erreur ? { 'aria-invalid': true as const } : {}),
        ...(decrit ? { 'aria-describedby': decrit } : {}),
      })}
      {aide && !erreur && (
        <p id={idAide} className="text-[13px] text-encre-douce">
          {aide}
        </p>
      )}
      {erreur && (
        <p id={idErreur} className="flex items-start gap-1.5 text-[13px] font-medium text-danger">
          <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
          {erreur}
        </p>
      )}
    </div>
  )
}

type ProprietesCommunes = {
  libelle: ReactNode
  erreur?: string | undefined
  aide?: ReactNode
  facultatif?: boolean
  classeConteneur?: string
}

export function ChampTexte({
  libelle,
  erreur,
  aide,
  facultatif,
  classeConteneur,
  className,
  ...props
}: ProprietesCommunes & ComponentProps<'input'>) {
  return (
    <EnveloppeChamp
      libelle={libelle}
      erreur={erreur}
      aide={aide}
      facultatif={facultatif}
      className={classeConteneur}
    >
      {(attributs) => (
        <input className={clsx(CLASSES_SAISIE, className)} {...attributs} {...props} />
      )}
    </EnveloppeChamp>
  )
}

export function ZoneTexte({
  libelle,
  erreur,
  aide,
  facultatif,
  classeConteneur,
  className,
  rows = 4,
  ...props
}: ProprietesCommunes & ComponentProps<'textarea'>) {
  return (
    <EnveloppeChamp
      libelle={libelle}
      erreur={erreur}
      aide={aide}
      facultatif={facultatif}
      className={classeConteneur}
    >
      {(attributs) => (
        <textarea
          rows={rows}
          className={clsx(CLASSES_SAISIE, 'font-lecture text-[17px] leading-relaxed', className)}
          {...attributs}
          {...props}
        />
      )}
    </EnveloppeChamp>
  )
}

export function ListeDeroulante({
  libelle,
  erreur,
  aide,
  facultatif,
  classeConteneur,
  className,
  children,
  ...props
}: ProprietesCommunes & ComponentProps<'select'>) {
  return (
    <EnveloppeChamp
      libelle={libelle}
      erreur={erreur}
      aide={aide}
      facultatif={facultatif}
      className={classeConteneur}
    >
      {(attributs) => (
        <select
          className={clsx(CLASSES_SAISIE, 'font-medium', className)}
          {...attributs}
          {...props}
        >
          {children}
        </select>
      )}
    </EnveloppeChamp>
  )
}

/** Case à cocher avec libellé et description facultative. */
export function CaseACocher({
  libelle,
  description,
  className,
  ...props
}: { libelle: ReactNode; description?: ReactNode } & Omit<ComponentProps<'input'>, 'type'>) {
  const id = useId()

  return (
    <div className={clsx('flex items-start gap-3', className)}>
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-encre"
        aria-describedby={description ? `${id}-desc` : undefined}
        {...props}
      />
      <div>
        <label htmlFor={id} className="font-medium">
          {libelle}
        </label>
        {description && (
          <p id={`${id}-desc`} className="text-[13px] text-encre-douce">
            {description}
          </p>
        )}
      </div>
    </div>
  )
}

export { CLASSES_LIBELLE, CLASSES_SAISIE }
