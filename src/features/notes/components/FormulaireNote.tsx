import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte, ListeDeroulante } from '@/components/ui/Champ'
import { useChoixLivres } from '@/features/seances/api'
import { appliquerErreursServeur } from '@/lib/formulaires'
import type { Note, TypeNote, VisibiliteNote } from '@/types/api'
import { useCategoriesNotes } from '../api'
import type { DonneesNote } from '../api'
import { TYPES_NOTE } from '../libelles'
import { ChoixPortee } from './ChoixPortee'
import { EditeurMarkdown } from './EditeurMarkdown'

const schema = z
  .object({
    livre_id: z.string().min(1, 'Choisissez un livre.'),
    type: z.enum(['idee_principale', 'passage_important', 'reflexion', 'question', 'critique']),
    titre: z.string().trim().max(150, '150 caractères au maximum.'),
    page: z
      .string()
      .trim()
      .refine((valeur) => valeur === '' || /^\d+$/.test(valeur), 'Indiquez un numéro de page.'),
    contenu: z
      .string()
      .trim()
      .min(1, 'Écrivez votre note.')
      .max(20000, '20 000 caractères au maximum.'),
    categorie_note_id: z.string(),
    visibilite: z.enum(['privee', 'communaute', 'publique']),
    communaute_id: z.string(),
  })
  .refine((valeurs) => valeurs.visibilite !== 'communaute' || valeurs.communaute_id !== '', {
    path: ['communaute_id'],
    message: 'Choisissez la communauté.',
  })
type Valeurs = z.infer<typeof schema>

interface Props {
  note?: Note
  /** Livre imposé (fiche du livre) : la liste de choix disparaît. */
  livreId?: string | undefined
  /** Livre présélectionné dans la liste de choix. */
  livreInitial?: string | undefined
  /** Version courte de la fiche du livre : ni titre ni catégorie. */
  compact?: boolean
  typeInitial?: TypeNote
  enCours: boolean
  libelleEnvoi: string
  onEnvoyer: (donnees: DonneesNote) => Promise<unknown>
  onAnnuler?: () => void
}

/** Note de lecture : type, page, texte (Markdown), catégorie et portée. */
export function FormulaireNote({
  note,
  livreId,
  livreInitial,
  compact = false,
  typeInitial = 'reflexion',
  enCours,
  libelleEnvoi,
  onEnvoyer,
  onAnnuler,
}: Props) {
  const livres = useChoixLivres()
  const categories = useCategoriesNotes()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const valeursVides = (
    type: TypeNote,
    visibilite: VisibiliteNote,
    communaute: string,
  ): Valeurs => ({
    livre_id: livreId ?? livreInitial ?? '',
    type,
    titre: '',
    page: '',
    contenu: '',
    categorie_note_id: '',
    visibilite,
    communaute_id: communaute,
  })
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: note
      ? {
          livre_id: note.livre.id,
          type: note.type,
          titre: note.titre ?? '',
          page: note.page === null ? '' : String(note.page),
          contenu: note.contenu,
          categorie_note_id: note.categorie?.id ?? '',
          visibilite: note.visibilite,
          communaute_id: note.communaute?.id ?? '',
        }
      : valeursVides(typeInitial, 'privee', ''),
  })
  const [contenu, visibilite, communauteId] = useWatch({
    control,
    name: ['contenu', 'visibilite', 'communaute_id'],
  })

  const envoyer = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await onEnvoyer({
        ...(note ? {} : { livre_id: valeurs.livre_id }),
        type: valeurs.type,
        titre: valeurs.titre.trim() || null,
        page: valeurs.page === '' ? null : Number(valeurs.page),
        contenu: valeurs.contenu.trim(),
        ...(compact ? {} : { categorie_note_id: valeurs.categorie_note_id || null }),
        visibilite: valeurs.visibilite,
        communaute_id: valeurs.visibilite === 'communaute' ? valeurs.communaute_id : null,
      })
      if (!note) reset(valeursVides(valeurs.type, valeurs.visibilite, valeurs.communaute_id))
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'livre_id',
          'type',
          'titre',
          'page',
          'contenu',
          'categorie_note_id',
          'visibilite',
          'communaute_id',
        ]),
      )
    }
  })

  return (
    <form onSubmit={envoyer} noValidate className="flex flex-col gap-6">
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

      {!livreId && !note && livres.data && (
        <ListeDeroulante
          libelle="Livre"
          erreur={errors.livre_id?.message}
          {...register('livre_id')}
        >
          <option value="">Choisir un livre de ma bibliothèque…</option>
          {livres.data?.map((livre) => (
            <option key={livre.id} value={livre.livre_id}>
              {livre.titre}
              {livre.auteurs.length > 0 ? ` — ${livre.auteurs.join(', ')}` : ''}
            </option>
          ))}
        </ListeDeroulante>
      )}

      <div className="flex flex-wrap gap-6">
        <ListeDeroulante
          libelle="Catégorie"
          classeConteneur="flex-[1_1_200px]"
          erreur={errors.type?.message}
          {...register('type')}
        >
          {TYPES_NOTE.map((type) => (
            <option key={type.code} value={type.code}>
              {type.libelle}
            </option>
          ))}
        </ListeDeroulante>
        <ChampTexte
          libelle="Page"
          type="number"
          inputMode="numeric"
          min={0}
          classeConteneur="w-24"
          className="text-[22px] font-medium"
          erreur={errors.page?.message}
          {...register('page')}
        />
      </div>

      {!compact && (
        <ChampTexte
          libelle="Titre"
          facultatif
          erreur={errors.titre?.message}
          {...register('titre')}
        />
      )}

      <EditeurMarkdown
        libelle="Votre note"
        valeur={contenu}
        onValeur={(texte) => setValue('contenu', texte, { shouldValidate: !!errors.contenu })}
        placeholder="Qu’est-ce que ce passage éveille en vous ?"
        erreur={errors.contenu?.message}
        aide="Paraphrasez plutôt que de recopier : une citation se range dans « Citations »."
        rows={compact ? 6 : 10}
      />

      {!compact && categories.data && (
        <ListeDeroulante
          libelle="Classement personnel"
          facultatif
          {...register('categorie_note_id')}
        >
          <option value="">Non classée</option>
          {categories.data?.map((categorie) => (
            <option key={categorie.id} value={categorie.id}>
              {categorie.nom}
            </option>
          ))}
        </ListeDeroulante>
      )}

      <ChoixPortee
        visibilite={visibilite}
        communauteId={communauteId}
        erreur={errors.communaute_id?.message ?? errors.visibilite?.message}
        onChange={(nouvelle, communaute) => {
          setValue('visibilite', nouvelle)
          setValue('communaute_id', communaute)
        }}
      />

      <div className="flex flex-wrap gap-3">
        <Bouton
          type="submit"
          enCours={enCours}
          className={compact ? 'w-full justify-between' : undefined}
        >
          {libelleEnvoi}
        </Bouton>
        {onAnnuler && (
          <Bouton variante="secondaire" onClick={onAnnuler}>
            Annuler
          </Bouton>
        )}
      </div>
    </form>
  )
}
