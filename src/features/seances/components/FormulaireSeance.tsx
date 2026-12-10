import { zodResolver } from '@hookform/resolvers/zod'
import { BookPlus, NotebookPen } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { CaseACocher, ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { SqueletteFormulaire } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { useMesCarnets } from '@/features/carnets/api'
import { dateIso, dureeLisible } from '@/lib/format'
import { appliquerErreursServeur } from '@/lib/formulaires'
import type { Carnet, ChoixLivre, Seance } from '@/types/api'
import { useChoixLivres } from '../api'
import type { DonneesSeance } from '../api'
import { RESSENTIS } from '../libelles'
import { Chronometre } from './Chronometre'

const entier = z
  .string()
  .trim()
  .refine((valeur) => valeur === '' || /^\d+$/.test(valeur), 'Indiquez un nombre entier.')

const schema = z
  .object({
    carnet_id: z.string().min(1, 'Choisissez un carnet.'),
    livre_id: z.string().min(1, 'Choisissez un livre.'),
    date_lecture: z.string().min(1, 'Indiquez la date de la séance.'),
    heure_debut: z.string(),
    heure_fin: z.string(),
    duree_minutes: entier,
    page_debut: entier,
    page_fin: entier,
    pages_lues: entier,
    resume: z.string().max(5000, '5 000 caractères au maximum.'),
    ressenti: z.string().max(2000, '2 000 caractères au maximum.'),
    notes_complementaires: z.string().max(5000, '5 000 caractères au maximum.'),
    livre_termine: z.boolean(),
  })
  .superRefine((valeurs, contexte) => {
    const erreur = (champ: string, message: string) =>
      contexte.addIssue({ code: 'custom', path: [champ], message })

    if (valeurs.date_lecture > dateIso()) {
      erreur('date_lecture', 'La séance ne peut pas être dans le futur.')
    }

    if (valeurs.page_debut !== '' && valeurs.page_fin !== '') {
      if (Number(valeurs.page_fin) < Number(valeurs.page_debut)) {
        erreur('page_fin', 'La page de fin doit suivre la page de début.')
      }
    } else if (valeurs.pages_lues === '') {
      erreur('pages_lues', 'Indiquez les pages de début et de fin, ou le nombre de pages lues.')
    }

    if (valeurs.heure_debut && valeurs.heure_fin) {
      if (valeurs.heure_debut === valeurs.heure_fin) {
        erreur('heure_fin', 'L’heure de fin doit différer de l’heure de début.')
      }
    } else if (valeurs.duree_minutes === '') {
      erreur('duree_minutes', 'Indiquez la durée, ou les heures de début et de fin.')
    } else if (Number(valeurs.duree_minutes) < 1 || Number(valeurs.duree_minutes) > 1440) {
      erreur('duree_minutes', 'Entre 1 et 1 440 minutes.')
    }
  })
type Valeurs = z.infer<typeof schema>

function nombre(valeur: string): number | null {
  return valeur === '' ? null : Number(valeur)
}

/** « 23:40 » + 45 min → « 00:25 » */
function heureApres(debut: string, minutes: number): string {
  const [heures = 0, mins = 0] = debut.split(':').map(Number)
  const total = (heures * 60 + mins + minutes) % 1440

  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function minutesEntre(debut: string, fin: string): number | null {
  if (!debut || !fin || debut === fin) return null
  const [hd = 0, md = 0] = debut.split(':').map(Number)
  const [hf = 0, mf = 0] = fin.split(':').map(Number)

  return (hf * 60 + mf - (hd * 60 + md) + 1440) % 1440
}

interface Props {
  seance?: Seance
  carnetInitial?: string | null
  livreInitial?: string | null
  enCours: boolean
  libelleEnvoi: string
  onEnvoyer: (carnetId: string, donnees: DonneesSeance) => Promise<unknown>
  onAnnuler: () => void
}

/**
 * Formulaire d'une séance (création ou modification). Charge d'abord mes
 * carnets et mes livres : sans l'un ou l'autre, il invite à en créer.
 */
export function FormulaireSeance(props: Props) {
  const carnets = useMesCarnets(false)
  const livres = useChoixLivres()

  if (carnets.isPending || livres.isPending) return <SqueletteFormulaire champs={6} />
  if (carnets.isError || livres.isError) {
    return (
      <ErreurChargement
        message={(carnets.error ?? livres.error)?.message ?? ''}
        onReessayer={() => {
          void carnets.refetch()
          void livres.refetch()
        }}
      />
    )
  }

  if (carnets.data.length === 0) {
    return (
      <EtatVide
        icone={NotebookPen}
        titre="Créez d’abord un carnet"
        actions={<BoutonLien to="/carnets">Mes carnets</BoutonLien>}
      >
        Chaque séance est consignée dans l’un de vos carnets de lecture.
      </EtatVide>
    )
  }

  if (livres.data.length === 0) {
    return (
      <EtatVide
        icone={BookPlus}
        titre="Ajoutez d’abord un livre"
        actions={<BoutonLien to="/bibliotheque/ajouter">Ajouter un livre</BoutonLien>}
      >
        Une séance porte sur un livre de votre bibliothèque.
      </EtatVide>
    )
  }

  return <Formulaire {...props} carnets={carnets.data} livres={livres.data} />
}

function Formulaire({
  seance,
  carnetInitial,
  livreInitial,
  enCours,
  libelleEnvoi,
  onEnvoyer,
  onAnnuler,
  carnets,
  livres,
}: Props & { carnets: Carnet[]; livres: ChoixLivre[] }) {
  const [aujourdhui] = useState(() => dateIso())
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const [valeursInitiales] = useState<Valeurs>(() => {
    const carnet_id =
      seance?.carnet?.id ??
      carnets.find((carnet) => carnet.id === carnetInitial)?.id ??
      carnets[0]?.id ??
      ''
    const livre =
      livres.find((choix) => choix.id === (seance?.livre.entree_id ?? livreInitial)) ?? livres[0]
    const texte = (valeur: number | string | null | undefined) =>
      valeur === null || valeur === undefined ? '' : String(valeur)

    return {
      carnet_id,
      livre_id: livre?.id ?? '',
      date_lecture: seance?.date_lecture ?? aujourdhui,
      heure_debut: seance?.heure_debut ?? '',
      heure_fin: seance?.heure_fin ?? '',
      duree_minutes: texte(seance?.duree_minutes),
      page_debut: seance ? texte(seance.page_debut) : texte(livre?.page_actuelle),
      page_fin: texte(seance?.page_fin),
      pages_lues: texte(seance?.pages_lues),
      resume: seance?.resume ?? '',
      ressenti: seance?.ressenti ?? '',
      notes_complementaires: seance?.notes_complementaires ?? '',
      livre_termine: false,
    }
  })

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<Valeurs>({ resolver: zodResolver(schema), defaultValues: valeursInitiales })

  const [livreId, heureDebut, heureFin, pageDebut, pageFin, ressenti] = useWatch({
    control,
    name: ['livre_id', 'heure_debut', 'heure_fin', 'page_debut', 'page_fin', 'ressenti'],
  })
  const livre = livres.find((choix) => choix.id === livreId)
  const dureeCalculee = minutesEntre(heureDebut, heureFin)
  const pagesCalculees =
    pageDebut !== '' && pageFin !== '' && Number(pageFin) >= Number(pageDebut)
      ? Number(pageFin) - Number(pageDebut)
      : null
  const pagesAuto = pageDebut !== '' && pageFin !== ''

  const envoyer = handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    const duree = minutesEntre(valeurs.heure_debut, valeurs.heure_fin)
    try {
      await onEnvoyer(valeurs.carnet_id, {
        livre_bibliotheque_id: valeurs.livre_id,
        ...(seance ? { carnet_lecture_id: valeurs.carnet_id } : {}),
        date_lecture: valeurs.date_lecture,
        heure_debut: valeurs.heure_debut || null,
        heure_fin: valeurs.heure_fin || null,
        page_debut: nombre(valeurs.page_debut),
        page_fin: nombre(valeurs.page_fin),
        pages_lues:
          valeurs.page_debut !== '' && valeurs.page_fin !== '' ? null : nombre(valeurs.pages_lues),
        duree_minutes: duree === null ? nombre(valeurs.duree_minutes) : null,
        resume: valeurs.resume.trim() || null,
        ressenti: valeurs.ressenti.trim() || null,
        notes_complementaires: valeurs.notes_complementaires.trim() || null,
        livre_termine: valeurs.livre_termine,
      })
    } catch (erreur) {
      setErreurGenerale(
        appliquerErreursServeur(
          erreur,
          setError,
          [
            'date_lecture',
            'heure_debut',
            'heure_fin',
            'duree_minutes',
            'page_debut',
            'page_fin',
            'pages_lues',
            'resume',
            'ressenti',
            'notes_complementaires',
          ],
          { livre_bibliotheque_id: 'livre_id', carnet_lecture_id: 'carnet_id' },
        ),
      )
    }
  })

  return (
    <form
      onSubmit={envoyer}
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
    >
      <Carte className="flex flex-col gap-5">
        {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}

        <div className="grid gap-4 sm:grid-cols-2">
          <ListeDeroulante
            libelle="Livre"
            erreur={errors.livre_id?.message}
            {...register('livre_id', {
              onChange: (evenement: { target: { value: string } }) => {
                const choisi = livres.find((choix) => choix.id === evenement.target.value)
                if (!seance && choisi && getValues('page_fin') === '') {
                  setValue('page_debut', String(choisi.page_actuelle))
                }
              },
            })}
          >
            {livres.map((choix) => (
              <option key={choix.id} value={choix.id}>
                {choix.titre}
                {choix.auteurs.length > 0 ? ` — ${choix.auteurs.join(', ')}` : ''}
              </option>
            ))}
          </ListeDeroulante>
          <ListeDeroulante
            libelle="Carnet"
            erreur={errors.carnet_id?.message}
            {...register('carnet_id')}
          >
            {carnets.map((carnet) => (
              <option key={carnet.id} value={carnet.id}>
                {carnet.titre}
              </option>
            ))}
          </ListeDeroulante>
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-4">
          <legend className="mb-2 titre-display text-lg">Quand</legend>
          <ChampTexte
            libelle="Date"
            type="date"
            max={aujourdhui}
            erreur={errors.date_lecture?.message}
            {...register('date_lecture')}
          />
          <ChampTexte
            libelle="Début"
            type="time"
            facultatif
            erreur={errors.heure_debut?.message}
            {...register('heure_debut')}
          />
          <ChampTexte
            libelle="Fin"
            type="time"
            facultatif
            erreur={errors.heure_fin?.message}
            {...register('heure_fin')}
          />
          {dureeCalculee === null ? (
            <ChampTexte
              libelle="Durée (min)"
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              erreur={errors.duree_minutes?.message}
              {...register('duree_minutes')}
            />
          ) : (
            <Calcule libelle="Durée">{dureeLisible(dureeCalculee)}</Calcule>
          )}
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 titre-display text-lg">Pages</legend>
          <ChampTexte
            libelle="Page de début"
            type="number"
            inputMode="numeric"
            min={0}
            facultatif
            erreur={errors.page_debut?.message}
            {...register('page_debut')}
          />
          <ChampTexte
            libelle="Page de fin"
            type="number"
            inputMode="numeric"
            min={0}
            max={livre?.nombre_pages ?? undefined}
            facultatif
            aide={livre?.nombre_pages ? `Sur ${livre.nombre_pages} pages.` : undefined}
            erreur={errors.page_fin?.message}
            {...register('page_fin', {
              // Dernière page atteinte : on propose de terminer le livre (décochable).
              onChange: (evenement: { target: { value: string } }) => {
                const pages = livre?.nombre_pages
                if (!seance && pages && Number(evenement.target.value) >= pages) {
                  setValue('livre_termine', true)
                }
              },
            })}
          />
          {pagesAuto ? (
            <Calcule libelle="Pages lues">{pagesCalculees ?? '—'}</Calcule>
          ) : (
            <ChampTexte
              libelle="Pages lues"
              type="number"
              inputMode="numeric"
              min={0}
              erreur={errors.pages_lues?.message}
              {...register('pages_lues')}
            />
          )}
        </fieldset>

        <ZoneTexte
          libelle="Résumé de la séance"
          facultatif
          rows={5}
          placeholder="Ce que je retiens de ces pages…"
          erreur={errors.resume?.message}
          {...register('resume')}
        />

        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-1 text-sm font-semibold">
            Ressenti <span className="font-normal text-encre-douce">(facultatif)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {RESSENTIS.map((mot) => (
              <button
                key={mot}
                type="button"
                aria-pressed={ressenti === mot}
                onClick={() =>
                  setValue('ressenti', ressenti === mot ? '' : mot, { shouldDirty: true })
                }
                className="min-h-10 rounded-xs border border-ligne-forte px-4 text-sm aria-pressed:border-accent aria-pressed:bg-accent-pale aria-pressed:text-accent"
              >
                {mot}
              </button>
            ))}
          </div>
          <ZoneTexte
            libelle="Ressenti en quelques mots"
            rows={2}
            erreur={errors.ressenti?.message}
            {...register('ressenti')}
          />
        </fieldset>

        <ZoneTexte
          libelle="Notes complémentaires"
          facultatif
          rows={3}
          erreur={errors.notes_complementaires?.message}
          {...register('notes_complementaires')}
        />

        {livre && livre.statut !== 'termine' && (
          <CaseACocher
            libelle="J’ai terminé ce livre"
            description="Le livre passera à « Terminé » à la date de la séance."
            {...register('livre_termine')}
          />
        )}

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-ligne pt-5">
          <Bouton variante="secondaire" onClick={onAnnuler}>
            Annuler
          </Bouton>
          <Bouton type="submit" enCours={enCours}>
            {libelleEnvoi}
          </Bouton>
        </div>
      </Carte>

      <Carte titre="Chronomètre de lecture" className="max-lg:order-first lg:sticky lg:top-6">
        <Chronometre
          onDuree={(minutes) => {
            const debut = getValues('heure_debut')
            if (debut) {
              setValue('heure_fin', heureApres(debut, minutes), { shouldDirty: true })
            } else {
              setValue('duree_minutes', String(minutes), { shouldDirty: true })
            }
          }}
        />
      </Carte>
    </form>
  )
}

/** Valeur déduite des autres champs, affichée à la place d'une saisie. */
function Calcule({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{libelle}</span>
      <output className="flex min-h-12 items-center rounded-xs bg-fond-doux px-3.5 font-medium">
        {children}
      </output>
      <span className="text-[13px] text-encre-douce">Calculé automatiquement.</span>
    </div>
  )
}
