import { CLASSES_LIBELLE, CLASSES_SAISIE } from '@/components/ui/Champ'
import { clsx } from 'clsx'
import { useId, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { TexteMarkdown } from '@/components/ui/TexteMarkdown'

type Outil = { libelle: string; avant: string; apres: string; ligne?: boolean }

const OUTILS: Outil[] = [
  { libelle: 'Surligner', avant: '**', apres: '**' },
  { libelle: 'Italique', avant: '_', apres: '_' },
  { libelle: 'Citation', avant: '> ', apres: '', ligne: true },
  { libelle: 'Liste', avant: '- ', apres: '', ligne: true },
]

interface Props extends Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> {
  libelle: string
  valeur: string
  onValeur: (valeur: string) => void
  erreur?: string | undefined
  aide?: string
}

/**
 * Zone de saisie Markdown : barre d'outils (surligner, italique, citation,
 * liste) et aperçu. Le texte reste du Markdown, jamais du HTML.
 */
export function EditeurMarkdown({
  libelle,
  valeur,
  onValeur,
  erreur,
  aide,
  rows = 6,
  ...props
}: Props) {
  const id = useId()
  const zone = useRef<HTMLTextAreaElement>(null)
  const [apercu, setApercu] = useState(false)

  const appliquer = ({ avant, apres, ligne }: Outil) => {
    const element = zone.current
    if (!element) return
    const { selectionStart: debut, selectionEnd: fin } = element
    const selection = valeur.slice(debut, fin)
    const insertion = ligne
      ? (selection || '')
          .split('\n')
          .map((l) => avant + l)
          .join('\n')
      : avant + (selection || '') + apres
    const prefixe = ligne && debut > 0 && valeur[debut - 1] !== '\n' ? '\n' : ''
    const texte = valeur.slice(0, debut) + prefixe + insertion + valeur.slice(fin)
    onValeur(texte)
    requestAnimationFrame(() => {
      element.focus()
      const curseur = debut + prefixe.length + (selection ? insertion.length : avant.length)
      element.setSelectionRange(curseur, curseur)
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label htmlFor={id} className={CLASSES_LIBELLE}>
          {libelle}
        </label>
        <div role="toolbar" aria-label="Mise en forme" className="flex flex-wrap gap-x-3">
          {OUTILS.map((outil) => (
            <button
              key={outil.libelle}
              type="button"
              disabled={apercu}
              onClick={() => appliquer(outil)}
              className="min-h-9 etiquette text-encre-douce hover:text-accent disabled:opacity-40"
            >
              {outil.libelle}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={apercu}
            onClick={() => setApercu((valeur) => !valeur)}
            className="min-h-9 etiquette text-encre aria-pressed:text-accent"
          >
            Aperçu
          </button>
        </div>
      </div>
      {apercu ? (
        <div className="min-h-36 rounded-controle border border-ligne bg-fond-doux px-3.5 py-2.5 text-lg leading-relaxed">
          {valeur.trim() ? (
            <TexteMarkdown texte={valeur} />
          ) : (
            <p className="text-encre-douce">Rien à prévisualiser.</p>
          )}
        </div>
      ) : (
        <textarea
          ref={zone}
          id={id}
          rows={rows}
          value={valeur}
          onChange={(evenement) => onValeur(evenement.target.value)}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur ? `${id}-erreur` : aide ? `${id}-aide` : undefined}
          className={clsx(CLASSES_SAISIE, 'font-lecture text-[17px] leading-relaxed')}
          {...props}
        />
      )}
      {aide && !erreur && (
        <p id={`${id}-aide`} className="text-[13px] text-encre-douce">
          {aide}
        </p>
      )}
      {erreur && (
        <p id={`${id}-erreur`} className="text-[13px] text-danger">
          {erreur}
        </p>
      )}
    </div>
  )
}
