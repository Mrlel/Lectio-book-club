import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { useChoixLivres } from '@/features/seances/api'
import { appliquerErreursServeur } from '@/lib/formulaires'
import type { Citation, VisibiliteNote } from '@/types/api'
import type { DonneesCitation } from '../api'
import { LONGUEUR_CITATION } from '../libelles'
import { ChoixPortee } from './ChoixPortee'

const schema = z
  .object({
    livre_id: z.string().min(1, 'Choisissez un livre.'),
    texte: z
      .string()
      .trim()
      .min(1, 'Recopiez la citation.')
      .max(
        LONGUEUR_CITATION,
        `Une citation se limite à ${LONGUEUR_CITATION} caractères : gardez un extrait court.`,
      ),
    attribution: z.string().trim().max(200, '200 caractères au maximum.'),
    page: z
      .string()
      .trim()
      .refine((valeur) => valeur === '' || /^\d+$/.test(valeur), 'Indiquez un numéro de page.'),
    commentaire: z.string().trim().max(5000, '5 000 caractères au maximum.'),
    visibilite: z.enum(['privee', 'communaute', 'publique']),
    communaute_id: z.string(),
  })
  .refine((valeurs) => valeurs.visibilite !== 'communaute' || valeurs.communaute_id !== '', {
    path: ['communaute_id'],
    message: 'Choisissez la communauté.',
  })
type Valeurs = z.infer<typeof schema>

/**
 * Citation courte et attribuée : 600 caractères au plus (droit d'auteur),
 * attribution pré-remplie par les auteurs du livre côté serveur.
 */
export function FormulaireCitation({
  citation,
  livreId,
  livreInitial,
  compact = false,
  enCours,
  libelleEnvoi,
  onEnvoyer,
  onAnnuler,
}: {
  citation?: Citation
  livreId?: string | undefined
  livreInitial?: string | undefined
  compact?: boolean
  enCours: boolean
  libelleEnvoi: string
  onEnvoyer: (donnees: DonneesCitation) => Promise<unknown>
  onAnnuler?: () => void
}) {
  const livres = useChoixLivres()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const vide = (visibilite: VisibiliteNote, communaute: string): Valeurs => ({
    livre_id: livreId ?? livreInitial ?? '',
    texte: '',
    attribution: '',
    page: '',
    commentaire: '',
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
    defaultValues: citation
      ? {
          livre_id: citation.livre.id,
          texte: citation.texte,
          attribution: citation.attribution,
          page: citation.page === null ? '' : String(citation.page),
          commentaire: citation.commentaire ?? '',
          visibilite: citation.visibilite,
          communaute_id: citation.communaute?.id ?? '',
        }
      : vide('privee', ''),
  })
  const [texte, livreChoisi, visibilite, communauteId] = useWatch({
    control,
    name: ['texte', 'livre_id', 'visibilite', 'communaute_id'],
  })
  const auteurs = livres.data?.find((livre) => livre.livre_id === livreChoisi)?.auteurs ?? []

  const envoyer = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await onEnvoyer({
        ...(citation ? {} : { livre_id: valeurs.livre_id }),
        texte: valeurs.texte.trim(),
        attribution: valeurs.attribution.trim() || null,
        page: valeurs.page === '' ? null : Number(valeurs.page),
        commentaire: valeurs.commentaire.trim() || null,
        visibilite: valeurs.visibilite,
        communaute_id: valeurs.visibilite === 'communaute' ? valeurs.communaute_id : null,
      })
      if (!citation) reset(vide(valeurs.visibilite, valeurs.communaute_id))
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'livre_id',
          'texte',
          'attribution',
          'page',
          'commentaire',
          'visibilite',
          'communaute_id',
        ]),
      )
    }
  })

  return (
    <form onSubmit={envoyer} noValidate className="flex flex-col gap-6">
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

      {!livreId && !citation && livres.data && (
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

      <ZoneTexte
        libelle="Citation"
        rows={compact ? 4 : 5}
        maxLength={LONGUEUR_CITATION}
        placeholder="Un extrait court, recopié fidèlement."
        aide={`${texte.length} / ${LONGUEUR_CITATION} caractères — un extrait, pas un passage entier.`}
        erreur={errors.texte?.message}
        {...register('texte')}
      />

      <div className="flex flex-wrap gap-6">
        <ChampTexte
          libelle="Attribution"
          classeConteneur="flex-[1_1_200px]"
          placeholder={auteurs.length ? auteurs.join(', ') : 'Auteur de la citation'}
          aide={auteurs.length && !citation ? 'Laissez vide pour l’auteur du livre.' : undefined}
          erreur={errors.attribution?.message}
          {...register('attribution')}
        />
        <ChampTexte
          libelle="Page"
          type="number"
          inputMode="numeric"
          min={0}
          classeConteneur="w-24"
          erreur={errors.page?.message}
          {...register('page')}
        />
      </div>

      {!compact && (
        <ZoneTexte
          libelle="Commentaire"
          facultatif
          rows={3}
          erreur={errors.commentaire?.message}
          {...register('commentaire')}
        />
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
