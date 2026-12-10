import { clsx } from 'clsx'
import { ChevronRight, Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { useFieldArray } from 'react-hook-form'
import type { UseFormReturn } from 'react-hook-form'
import { Bouton } from '@/components/ui/Bouton'
import { CLASSES_SAISIE, ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { useDiffere } from '@/lib/useDiffere'
import { useCategories, useGenres, useSuggestionsAuteurs } from '../api'
import { LANGUES, ROLES_AUTEUR } from '../libelles'
import type { ValeursFiche } from '../schemas'

/** Champs repliés sous « Plus d'informations » : leur erreur rouvre le bloc. */
const CHAMPS_DETAILS = [
  'nombre_pages',
  'sous_titre',
  'isbn',
  'editeur',
  'annee_publication',
  'langue',
  'categorie_id',
  'genres',
  'description',
] as const

/**
 * Champs de la fiche bibliographique, partagés entre l'ajout d'un livre et la
 * correction d'une fiche existante. Seuls le titre, les auteurs et le nombre
 * de pages sont visibles d'emblée ; le reste, facultatif, est replié.
 */
export function ChampsFiche({
  form,
  detailsOuverts = false,
}: {
  form: UseFormReturn<ValeursFiche>
  /** Ouvrir d'emblée les informations facultatives (correction d'une fiche). */
  detailsOuverts?: boolean
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form
  const contributeurs = useFieldArray({ control, name: 'auteurs' })
  const categories = useCategories()
  const genres = useGenres()
  const idSuggestions = useId()
  const [saisieAuteur, setSaisieAuteur] = useState('')
  const suggestions = useSuggestionsAuteurs(useDiffere(saisieAuteur.trim()))
  const [ouverts, setOuverts] = useState(detailsOuverts)
  const erreurCachee = CHAMPS_DETAILS.some((champ) => errors[champ] !== undefined)

  return (
    <div className="flex flex-col gap-5">
      <ChampTexte libelle="Titre" erreur={errors.titre?.message} {...register('titre')} />

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1.5 text-sm font-semibold">Auteur</legend>
        <datalist id={idSuggestions}>
          {suggestions.data?.map((auteur) => (
            <option key={auteur.id} value={auteur.nom_complet}>
              {auteur.nom_complet}
            </option>
          ))}
        </datalist>
        {contributeurs.fields.map((champ, index) => {
          const erreur = errors.auteurs?.[index]?.nom?.message
          const { onChange, ...enregistrement } = register(`auteurs.${index}.nom`)

          return (
            <div key={champ.id} className="flex flex-col gap-1">
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label={`Nom du contributeur ${index + 1}`}
                  placeholder="Prénom Nom"
                  list={idSuggestions}
                  autoComplete="off"
                  aria-invalid={erreur ? true : undefined}
                  className={clsx(CLASSES_SAISIE, 'min-w-0 flex-[1_1_220px]')}
                  onChange={(evenement) => {
                    setSaisieAuteur(evenement.target.value)
                    void onChange(evenement)
                  }}
                  {...enregistrement}
                />
                <select
                  aria-label={`Rôle du contributeur ${index + 1}`}
                  className={clsx(CLASSES_SAISIE, 'w-auto font-medium')}
                  {...register(`auteurs.${index}.role`)}
                >
                  {ROLES_AUTEUR.map((role) => (
                    <option key={role.code} value={role.code}>
                      {role.libelle}
                    </option>
                  ))}
                </select>
                {contributeurs.fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => contributeurs.remove(index)}
                    aria-label={`Retirer le contributeur ${index + 1}`}
                    className="flex size-12 items-center justify-center rounded-xs text-encre-douce hover:bg-fond-doux hover:text-danger"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </button>
                )}
              </div>
              {erreur && <p className="text-[13px] text-danger">{erreur}</p>}
            </div>
          )
        })}
        {errors.auteurs?.root?.message && (
          <p className="text-[13px] text-danger">{errors.auteurs.root.message}</p>
        )}
        {errors.auteurs?.message && (
          <p className="text-[13px] text-danger">{errors.auteurs.message}</p>
        )}
        {contributeurs.fields.length < 10 && (
          <Bouton
            variante="fantome"
            className="self-start px-3"
            icone={<Plus aria-hidden="true" className="size-4.5" />}
            onClick={() => contributeurs.append({ nom: '', role: 'auteur' })}
          >
            Ajouter un auteur, traducteur…
          </Bouton>
        )}
      </fieldset>

      <details
        open={ouverts || erreurCachee}
        onToggle={(evenement) => setOuverts(evenement.currentTarget.open)}
        className="group border-t border-ligne pt-4"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden="true"
            className="size-4.5 transition-transform group-open:rotate-90"
          />
          Plus d’informations
          <span className="font-normal text-encre-douce">
            (facultatif : nombre de pages, ISBN, éditeur, genres…)
          </span>
        </summary>
        <div className="mt-4 flex flex-col gap-5">
          <ChampTexte
            libelle="Sous-titre"
            erreur={errors.sous_titre?.message}
            {...register('sous_titre')}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <ChampTexte
              libelle="Nombre de pages"
              inputMode="numeric"
              aide="Pour suivre votre progression ; rempli d’après le PDF si vous en joignez un."
              erreur={errors.nombre_pages?.message}
              {...register('nombre_pages')}
            />
            <ChampTexte
              libelle="ISBN"
              inputMode="numeric"
              placeholder="978-2-07-036024-6"
              erreur={errors.isbn?.message}
              {...register('isbn')}
            />
            <ChampTexte
              libelle="Éditeur"
              erreur={errors.editeur?.message}
              {...register('editeur')}
            />
            <ChampTexte
              libelle="Année de publication"
              inputMode="numeric"
              erreur={errors.annee_publication?.message}
              {...register('annee_publication')}
            />
            <ListeDeroulante
              libelle="Langue"
              erreur={errors.langue?.message}
              {...register('langue')}
            >
              <option value="">Non précisée</option>
              {LANGUES.map((langue) => (
                <option key={langue.code} value={langue.code}>
                  {langue.libelle}
                </option>
              ))}
            </ListeDeroulante>
            <ListeDeroulante
              libelle="Catégorie"
              erreur={errors.categorie_id?.message}
              {...register('categorie_id')}
            >
              <option value="">Non précisée</option>
              {categories.data?.map((categorie) => (
                <option key={categorie.id} value={categorie.id.toString()}>
                  {categorie.nom}
                </option>
              ))}
            </ListeDeroulante>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">
              Genres <span className="font-normal text-encre-douce">(5 au maximum)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {genres.data?.map((genre) => (
                <label
                  key={genre.id}
                  className="flex min-h-10 cursor-pointer items-center rounded-xs border border-ligne-forte px-3.5 text-sm transition-colors hover:border-encre-douce has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                >
                  <input
                    type="checkbox"
                    value={genre.id.toString()}
                    className="sr-only"
                    {...register('genres')}
                  />
                  {genre.nom}
                </label>
              ))}
            </div>
            {errors.genres?.message && (
              <p className="mt-1.5 text-[13px] text-danger">{errors.genres.message}</p>
            )}
          </fieldset>

          <ZoneTexte
            libelle="Description"
            rows={4}
            erreur={errors.description?.message}
            {...register('description')}
          />
        </div>
      </details>
    </div>
  )
}
