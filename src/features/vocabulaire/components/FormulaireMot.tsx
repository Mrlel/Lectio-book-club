import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { useChoixLivres, useSeancesLivre } from '@/features/seances/api'
import { jourCalendaire } from '@/lib/format'
import { appliquerErreursServeur } from '@/lib/formulaires'
import type { MotVocabulaire } from '@/types/api'
import type { DonneesMot } from '../api'
import { NATURES, versListe } from '../libelles'

const schema = z.object({
  mot: z
    .string()
    .trim()
    .min(1, 'Écrivez le mot.')
    .max(100, '100 caractères au maximum.')
    .regex(
      /^[\p{L}\p{M}][\p{L}\p{M}'’\- .]*$/u,
      'Des lettres, espaces, traits d’union ou apostrophes.',
    ),
  nature_grammaticale: z.enum([
    'nom',
    'verbe',
    'adjectif',
    'adverbe',
    'pronom',
    'preposition',
    'conjonction',
    'interjection',
    'determinant',
    'locution',
    'autre',
  ]),
  definition: z
    .string()
    .trim()
    .min(1, 'Donnez sa définition.')
    .max(2000, '2 000 caractères au maximum.'),
  exemple: z.string().trim().max(500, 'Gardez un exemple court (500 caractères au plus).'),
  synonymes: z.string().refine((v) => versListe(v).length <= 10, '10 synonymes au plus.'),
  antonymes: z.string().refine((v) => versListe(v).length <= 10, '10 antonymes au plus.'),
  livre_id: z.string(),
  page: z
    .string()
    .trim()
    .refine((valeur) => valeur === '' || /^\d+$/.test(valeur), 'Indiquez un numéro de page.'),
  seance_id: z.string(),
})
type Valeurs = z.infer<typeof schema>

/** Mot du vocabulaire : le mot, sa définition, un exemple, d'où il vient. */
export function FormulaireMot({
  mot,
  livreInitial,
  seanceInitiale,
  enCours,
  libelleEnvoi,
  onEnvoyer,
  onAnnuler,
}: {
  mot?: MotVocabulaire
  livreInitial?: string | undefined
  seanceInitiale?: string | undefined
  enCours: boolean
  libelleEnvoi: string
  onEnvoyer: (donnees: DonneesMot) => Promise<unknown>
  onAnnuler?: () => void
}) {
  const livres = useChoixLivres()
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm<Valeurs>({
    resolver: zodResolver(schema),
    defaultValues: {
      mot: mot?.mot ?? '',
      nature_grammaticale: mot?.nature_grammaticale ?? 'nom',
      definition: mot?.definition ?? '',
      exemple: mot?.exemple ?? '',
      synonymes: mot?.synonymes.join(', ') ?? '',
      antonymes: mot?.antonymes.join(', ') ?? '',
      livre_id: mot ? (mot.livre?.id ?? '') : (livreInitial ?? ''),
      page: mot?.page != null ? String(mot.page) : '',
      seance_id: mot ? (mot.seances?.[0]?.id ?? '') : (seanceInitiale ?? ''),
    },
  })
  const livreId = useWatch({ control, name: 'livre_id' })
  const entree = livres.data?.find((livre) => livre.livre_id === livreId)
  // Le livre d'origine peut avoir quitté la bibliothèque : il reste proposé.
  const livreHorsBibliotheque =
    mot?.livre && !livres.data?.some((l) => l.livre_id === mot.livre?.id)

  const envoyer = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await onEnvoyer({
        mot: valeurs.mot.trim(),
        nature_grammaticale: valeurs.nature_grammaticale,
        definition: valeurs.definition.trim(),
        exemple: valeurs.exemple.trim() || null,
        synonymes: versListe(valeurs.synonymes),
        antonymes: versListe(valeurs.antonymes),
        livre_id: valeurs.livre_id || null,
        page: valeurs.page === '' ? null : Number(valeurs.page),
        seance_ids: valeurs.livre_id && valeurs.seance_id ? [valeurs.seance_id] : [],
      })
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(erreur, setError, [
          'mot',
          'nature_grammaticale',
          'definition',
          'exemple',
          'synonymes',
          'antonymes',
          'livre_id',
          'page',
        ]) ?? null,
      )
    }
  })

  return (
    <form onSubmit={envoyer} noValidate className="flex flex-col gap-7">
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

      <div className="flex flex-wrap gap-6">
        <ChampTexte
          libelle="Mot"
          classeConteneur="flex-[2_1_260px]"
          className="text-[28px] font-semibold tracking-[-0.03em]"
          autoCapitalize="none"
          erreur={errors.mot?.message}
          {...register('mot')}
        />
        <ListeDeroulante
          libelle="Nature"
          classeConteneur="flex-[1_1_160px]"
          erreur={errors.nature_grammaticale?.message}
          {...register('nature_grammaticale')}
        >
          {NATURES.map((nature) => (
            <option key={nature.code} value={nature.code}>
              {nature.libelle}
            </option>
          ))}
        </ListeDeroulante>
      </div>

      <ZoneTexte
        libelle="Définition"
        rows={3}
        erreur={errors.definition?.message}
        {...register('definition')}
      />
      <ZoneTexte
        libelle="Exemple"
        facultatif
        rows={2}
        maxLength={500}
        placeholder="La phrase où vous l’avez rencontré, ou la vôtre."
        erreur={errors.exemple?.message}
        {...register('exemple')}
      />
      <div className="flex flex-wrap gap-6">
        <ChampTexte
          libelle="Synonymes"
          facultatif
          classeConteneur="flex-[1_1_240px]"
          aide="Séparés par des virgules."
          erreur={errors.synonymes?.message}
          {...register('synonymes')}
        />
        <ChampTexte
          libelle="Antonymes"
          facultatif
          classeConteneur="flex-[1_1_240px]"
          aide="Séparés par des virgules."
          erreur={errors.antonymes?.message}
          {...register('antonymes')}
        />
      </div>

      {livres.data && (
        <div className="flex flex-wrap gap-6">
          <ListeDeroulante
            libelle="Livre d’origine"
            facultatif
            classeConteneur="flex-[2_1_260px]"
            erreur={errors.livre_id?.message}
            {...register('livre_id', { onChange: () => setValue('seance_id', '') })}
          >
            <option value="">Aucun</option>
            {livreHorsBibliotheque && mot.livre && (
              <option value={mot.livre.id}>{mot.livre.titre}</option>
            )}
            {livres.data.map((livre) => (
              <option key={livre.id} value={livre.livre_id}>
                {livre.titre}
              </option>
            ))}
          </ListeDeroulante>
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
      )}

      {entree && <ChoixSeance entreeId={entree.id} register={register('seance_id')} />}

      <div className="flex flex-wrap gap-3">
        <Bouton type="submit" enCours={enCours}>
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

/** Séance de lecture où le mot a été rencontré (parmi celles du livre). */
function ChoixSeance({
  entreeId,
  register,
}: {
  entreeId: string
  register: ReturnType<ReturnType<typeof useForm<Valeurs>>['register']>
}) {
  const seances = useSeancesLivre(entreeId)
  const liste = seances.data?.pages.flatMap((page) => page.data) ?? []

  if (!seances.data || liste.length === 0) return null

  return (
    <ListeDeroulante libelle="Séance" facultatif {...register}>
      <option value="">Aucune</option>
      {liste.map((seance) => (
        <option key={seance.id} value={seance.id}>
          {jourCalendaire(seance.date_lecture)}
          {seance.page_debut !== null && seance.page_fin !== null
            ? ` · p. ${seance.page_debut}–${seance.page_fin}`
            : ''}
        </option>
      ))}
    </ListeDeroulante>
  )
}
