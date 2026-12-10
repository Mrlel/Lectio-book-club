import { clsx } from 'clsx'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import type { Exercice, ResultatRevision } from '@/types/api'
import type { Reponse } from '../api'
import { abregeNature, LIBELLES_EXERCICE } from '../libelles'

interface Props {
  exercice: Exercice
  position: number
  total: number
  enCours: boolean
  /** Envoie la réponse ; renvoie la correction. */
  onRepondre: (reponse: Reponse) => Promise<ResultatRevision>
  onSuivant: (reussie: boolean) => void
  /** Carte compacte (colonne de la page Vocabulaire). */
  compacte?: boolean
}

/**
 * Un exercice de révision sur la carte noire de la maquette : carte
 * mémoire (auto-évaluation), choix multiple, mot ou phrase à écrire.
 */
export function ExerciceRevision({
  exercice,
  position,
  total,
  enCours,
  onRepondre,
  onSuivant,
  compacte = false,
}: Props) {
  const [retourne, setRetourne] = useState(false)
  const [saisie, setSaisie] = useState('')
  const [choisi, setChoisi] = useState<string | null>(null)
  const [resultat, setResultat] = useState<ResultatRevision | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const idSaisie = useId()
  const refDepart = useRef<HTMLButtonElement & HTMLInputElement>(null)
  const refConnu = useRef<HTMLButtonElement>(null)
  const refSuivant = useRef<HTMLButtonElement>(null)

  // Enchaînement au clavier : le focus suit l'exercice (pas dans la colonne compacte au chargement).
  useEffect(() => {
    if (!compacte) refDepart.current?.focus()
  }, [compacte])
  useEffect(() => {
    if (retourne) refConnu.current?.focus()
  }, [retourne])
  useEffect(() => {
    if (resultat) refSuivant.current?.focus()
  }, [resultat])
  const { question, type_exercice: type } = exercice
  const base = { mot_vocabulaire_id: exercice.mot_vocabulaire_id, type_exercice: type }

  const repondre = async (reponse: Reponse) => {
    setErreur(null)
    try {
      const correction = await onRepondre(reponse)
      if (type === 'carte_memoire') onSuivant(correction.reussie)
      else setResultat(correction)
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'La réponse n’a pas pu être enregistrée.')
    }
  }

  const envoyerSaisie = (evenement: FormEvent) => {
    evenement.preventDefault()
    if (saisie.trim()) void repondre({ ...base, reponse: saisie.trim() })
  }

  return (
    <section
      aria-label={`Exercice ${position} sur ${total}`}
      className={clsx(
        'flex flex-col justify-between gap-5 bg-encre text-white',
        compacte ? 'min-h-96 p-7' : 'min-h-[440px] p-7 sm:p-10',
      )}
    >
      <p className="flex justify-between gap-3 etiquette text-[#B9B9B5]">
        <span>{compacte ? 'Révision du jour' : LIBELLES_EXERCICE[type]}</span>
        <span>
          {position} / {total}
        </span>
      </p>

      <div>
        {question.mot ? (
          <p
            className={clsx(
              'leading-none font-semibold tracking-[-0.05em] break-words',
              compacte ? 'text-5xl' : 'text-5xl sm:text-[64px]',
            )}
            lang="fr"
          >
            {question.mot}
          </p>
        ) : question.phrase ? (
          <p className="font-lecture text-2xl leading-snug italic">« {question.phrase} »</p>
        ) : (
          <p className="font-lecture text-2xl leading-snug">{question.definition}</p>
        )}
        <p className="mt-2 font-lecture text-[#B9B9B5] italic">
          {abregeNature(exercice.nature_grammaticale)}
          {question.phrase && question.definition && <> — {question.definition}</>}
        </p>
      </div>

      <div className="flex min-h-28 flex-col justify-end gap-4">
        {erreur && <Alerte ton="erreur">{erreur}</Alerte>}

        {type === 'carte_memoire' &&
          exercice.verso &&
          (retourne ? (
            <>
              <div>
                <p className="font-lecture text-xl leading-snug">{exercice.verso.definition}</p>
                {exercice.verso.exemple && (
                  <p className="mt-2 font-lecture text-[#B9B9B5] italic">
                    « {exercice.verso.exemple} »
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <BoutonCarte
                  disabled={enCours}
                  onClick={() => void repondre({ ...base, qualite: 2 })}
                >
                  À revoir
                </BoutonCarte>
                <BoutonCarte
                  ref={refConnu}
                  plein
                  disabled={enCours}
                  onClick={() => void repondre({ ...base, qualite: 4 })}
                >
                  Je le sais
                </BoutonCarte>
              </div>
            </>
          ) : (
            <div>
              <BoutonCarte ref={refDepart} onClick={() => setRetourne(true)}>
                Voir la définition
              </BoutonCarte>
            </div>
          ))}

        {exercice.choix && (
          <fieldset disabled={enCours || resultat !== null} className="flex flex-col gap-2">
            <legend className="sr-only">
              {type === 'qcm_definition' ? 'Choisissez la définition' : 'Choisissez le mot'}
            </legend>
            {exercice.choix.map((choix) => {
              const bon = resultat && choix.id === exercice.mot_vocabulaire_id
              const faux = resultat && choix.id === choisi && !resultat.reussie

              return (
                <button
                  key={choix.id}
                  type="button"
                  onClick={() => {
                    setChoisi(choix.id)
                    void repondre({ ...base, reponse: choix.id })
                  }}
                  aria-pressed={choisi === choix.id}
                  className={clsx(
                    'min-h-12 border px-4 py-2.5 text-left',
                    type === 'qcm_definition'
                      ? 'font-lecture text-[17px]'
                      : 'text-lg font-semibold',
                    bon
                      ? 'border-surligneur bg-surligneur text-encre'
                      : faux
                        ? 'border-accent bg-accent text-white line-through'
                        : 'border-white/40 hover:border-white',
                  )}
                >
                  {choix.texte}
                </button>
              )
            })}
          </fieldset>
        )}

        {(type === 'saisie_mot' || type === 'phrase_a_completer') && (
          <form onSubmit={envoyerSaisie} className="flex flex-col gap-3">
            <label htmlFor={idSaisie} className="etiquette text-[#B9B9B5]">
              Le mot
              {question.indice &&
                ` · commence par « ${question.indice.premiere_lettre} », ${question.indice.longueur} lettres`}
            </label>
            <div className="flex gap-2.5">
              <input
                id={idSaisie}
                value={saisie}
                onChange={(evenement) => setSaisie(evenement.target.value)}
                readOnly={resultat !== null}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                ref={refDepart}
                maxLength={100}
                className="champ champ-sombre min-w-0 flex-1 text-2xl font-semibold"
              />
              {resultat === null && (
                <BoutonCarte type="submit" plein disabled={enCours || !saisie.trim()}>
                  Valider
                </BoutonCarte>
              )}
            </div>
          </form>
        )}

        {resultat && (
          <output className="flex flex-col gap-3">
            <p className="font-semibold">
              {resultat.reussie ? (
                <span className="bg-surligneur px-1 text-encre">
                  {resultat.qualite === 4 && type !== 'qcm_definition' && type !== 'qcm_mot'
                    ? 'Juste, à l’accent près.'
                    : 'Juste.'}
                </span>
              ) : (
                <>
                  Pas tout à fait :{' '}
                  <span className="text-surligneur">{resultat.bonne_reponse.mot}</span>
                </>
              )}
            </p>
            {!resultat.reussie && type !== 'qcm_definition' && (
              <p className="font-lecture text-[#B9B9B5]">{resultat.bonne_reponse.definition}</p>
            )}
            <div>
              <BoutonCarte ref={refSuivant} plein onClick={() => onSuivant(resultat.reussie)}>
                {position < total ? 'Suivant' : 'Terminer'}
              </BoutonCarte>
            </div>
          </output>
        )}
      </div>
    </section>
  )
}

function BoutonCarte({
  plein = false,
  className,
  ...props
}: React.ComponentProps<'button'> & { plein?: boolean }) {
  return (
    <button
      type="button"
      className={clsx(
        'min-h-12 border px-5.5 font-semibold disabled:opacity-50',
        plein
          ? 'border-surligneur bg-surligneur text-encre'
          : 'border-white bg-transparent text-white',
        className,
      )}
      {...props}
    />
  )
}
