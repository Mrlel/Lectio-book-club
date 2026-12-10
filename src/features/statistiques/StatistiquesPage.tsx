import { clsx } from 'clsx'
import { BarChart3, ChevronLeft, ChevronRight, Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { OngletsFiltre } from '@/components/ui/Filtres'
import { Histogramme } from '@/components/ui/Histogramme'
import { SqueletteChiffres } from '@/components/ui/Squelette'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import type { VueStatistiques } from '@/features/objectifs/api'
import { useStatistiques } from '@/features/objectifs/api'
import { dateLocale, libellePeriode } from '@/features/objectifs/libelles'
import { dureeLisible, jourCalendaire } from '@/lib/format'
import type { Statistiques, TotauxStatistiques } from '@/types/api'

const VUES: { code: VueStatistiques; libelle: string }[] = [
  { code: 'semaine', libelle: 'Semaine' },
  { code: 'mois', libelle: 'Mois' },
  { code: 'annee', libelle: 'Année' },
]

const PRECEDENTE: Record<VueStatistiques, string> = {
  semaine: 'la semaine précédente',
  mois: 'le mois précédent',
  annee: 'l’année précédente',
}

const JOURS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const formatMoisCourt = new Intl.DateTimeFormat('fr-FR', { month: 'short' })
const formatMoisLong = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })

const CHIFFRES: {
  cle: keyof TotauxStatistiques
  libelle: (n: number) => string
  format?: (n: number) => string
}[] = [
  { cle: 'minutes', libelle: () => 'de lecture', format: dureeLisible },
  { cle: 'pages', libelle: (n) => (n > 1 ? 'pages lues' : 'page lue') },
  { cle: 'seances', libelle: (n) => (n > 1 ? 'séances' : 'séance') },
  { cle: 'jours_lecture', libelle: (n) => (n > 1 ? 'jours de lecture' : 'jour de lecture') },
  { cle: 'livres_termines', libelle: (n) => (n > 1 ? 'livres terminés' : 'livre terminé') },
  { cle: 'mots', libelle: (n) => (n > 1 ? 'nouveaux mots' : 'nouveau mot') },
  { cle: 'notes', libelle: (n) => (n > 1 ? 'notes et citations' : 'note ou citation') },
]

function estVue(valeur: string | null): valeur is VueStatistiques {
  return valeur === 'semaine' || valeur === 'mois' || valeur === 'annee'
}

/** Mes statistiques de lecture, semaine par semaine, mois par mois, année par année. */
export function StatistiquesPage() {
  const [parametres, setParametres] = useSearchParams()
  const vueDemandee = parametres.get('vue')
  const vue: VueStatistiques = estVue(vueDemandee) ? vueDemandee : 'semaine'
  const date = parametres.get('date')
  const statistiques = useStatistiques(vue, date)

  const aller = (nouvelleVue: VueStatistiques, nouvelleDate: string | null) =>
    setParametres(nouvelleDate ? { vue: nouvelleVue, date: nouvelleDate } : { vue: nouvelleVue }, {
      replace: true,
    })

  return (
    <>
      <EnTetePage
        titre="Mes statistiques"
        sousTitre="Calculées à partir de vos séances, de vos livres et de vos mots. Personne d’autre ne les voit."
        actions={
          <BoutonLien
            to="/objectifs"
            variante="secondaire"
            icone={<Target aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
          >
            Mes objectifs
          </BoutonLien>
        }
      />
      <OngletsFiltre
        legende="Période"
        options={VUES}
        valeur={vue}
        onChange={(code) => aller(code, null)}
      />

      {statistiques.isPending ? (
        <SqueletteChiffres />
      ) : statistiques.isError ? (
        <ErreurChargement
          message={statistiques.error.message}
          onReessayer={() => void statistiques.refetch()}
        />
      ) : (
        <div
          className={clsx(
            'flex flex-col gap-12 transition-opacity',
            statistiques.isPlaceholderData && 'opacity-60',
          )}
        >
          <NavigationPeriode stats={statistiques.data} vue={vue} onAller={(d) => aller(vue, d)} />
          <Contenu stats={statistiques.data} vue={vue} />
        </div>
      )}
    </>
  )
}

function NavigationPeriode({
  stats,
  vue,
  onAller,
}: {
  stats: Statistiques
  vue: VueStatistiques
  onAller: (date: string | null) => void
}) {
  const premiere = stats.premiere_lecture
  const precedenteVide = premiere === null || stats.precedente < premiere
  const titre = libellePeriode(stats.periode, stats.debut, stats.fin)
  const bouton =
    'inline-flex size-11 items-center justify-center border border-ligne-forte hover:border-encre disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        className={bouton}
        aria-label={`Période précédente`}
        disabled={precedenteVide}
        onClick={() => onAller(stats.precedente)}
      >
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>
      <h2
        aria-live="polite"
        className="min-w-0 flex-1 text-center titre-display text-[21px] first-letter:uppercase sm:flex-none sm:text-[28px]"
      >
        {titre}
      </h2>
      <button
        type="button"
        className={bouton}
        aria-label="Période suivante"
        disabled={stats.suivante === null}
        onClick={() => onAller(stats.suivante)}
      >
        <ChevronRight aria-hidden="true" className="size-5" />
      </button>
      {stats.suivante !== null && (
        <button
          type="button"
          className="min-h-11 text-[14px] underline max-sm:basis-full"
          onClick={() => onAller(null)}
        >
          {vue === 'semaine' ? 'Cette semaine' : vue === 'mois' ? 'Ce mois-ci' : 'Cette année'}
        </button>
      )}
    </div>
  )
}

function Contenu({ stats, vue }: { stats: Statistiques; vue: VueStatistiques }) {
  const [mesure, setMesure] = useState<'minutes' | 'pages'>('minutes')
  const { totaux } = stats
  const vide =
    totaux.seances === 0 && totaux.livres_termines === 0 && totaux.mots === 0 && totaux.notes === 0

  if (vide) {
    return (
      <EtatVide
        icone={BarChart3}
        titre="Rien d’enregistré sur cette période"
        actions={
          <BoutonLien
            to="/seances/nouvelle"
            icone={<Plus aria-hidden="true" className="size-4.5" />}
          >
            Nouvelle séance
          </BoutonLien>
        }
      >
        Vos séances, livres terminés et mots notés apparaîtront ici.
      </EtatVide>
    )
  }

  const format = mesure === 'minutes' ? dureeLisible : (n: number) => `${n} p.`

  return (
    <>
      <dl className="cascade grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {CHIFFRES.map(({ cle, libelle, format: formater }) => {
          const valeur = totaux[cle]
          const ecart = valeur - stats.precedents[cle]
          const lisible = formater ?? ((n: number) => n.toLocaleString('fr-FR'))

          return (
            <div key={cle} className="flex flex-col gap-1 border-t border-encre pt-3">
              <dt className="order-2 etiquette text-encre-douce">{libelle(valeur)}</dt>
              <dd className="order-1 titre-display text-[40px] leading-none">{lisible(valeur)}</dd>
              <dd className="order-3 text-[13px] text-encre-douce">
                {ecart === 0
                  ? `Autant que ${PRECEDENTE[vue]}`
                  : `${ecart > 0 ? '+' : '−'}${lisible(Math.abs(ecart))} par rapport à ${PRECEDENTE[vue]}`}
              </dd>
            </div>
          )
        })}
      </dl>

      <Carte titre={mesure === 'minutes' ? 'Temps de lecture' : 'Pages lues'}>
        <div className="flex flex-col gap-5">
          <fieldset className="flex gap-2">
            <legend className="sr-only">Mesure affichée</legend>
            {(['minutes', 'pages'] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={mesure === code}
                onClick={() => setMesure(code)}
                className={clsx(
                  'min-h-9 rounded-full border px-3.5 text-[14px]',
                  mesure === code
                    ? 'border-encre bg-encre text-white'
                    : 'border-ligne-forte hover:border-encre',
                )}
              >
                {code === 'minutes' ? 'Temps' : 'Pages'}
              </button>
            ))}
          </fieldset>
          <Histogramme
            titre={`${mesure === 'minutes' ? 'Temps de lecture' : 'Pages lues'}, ${libellePeriode(stats.periode, stats.debut, stats.fin)}`}
            libelleValeur={mesure === 'minutes' ? 'Temps de lecture' : 'Pages lues'}
            format={format}
            points={stats.serie.map((point) => pointSerie(point, vue, mesure))}
          />
        </div>
      </Carte>

      <div className="grid items-start gap-14 lg:grid-cols-2">
        {stats.livres.length > 0 && <LivresLesPlusLus stats={stats} />}
        {stats.termines.length > 0 && (
          <Carte titre="Livres terminés" aparte={stats.termines.length}>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-5">
              {stats.termines.map((livre) => (
                <li key={livre.id} className="flex flex-col gap-2">
                  <Couverture livre={livre} largeur={96} />
                  <span className="text-[14px] leading-snug font-semibold">{livre.titre}</span>
                  {livre.termine_le && (
                    <span className="text-[12px] text-encre-douce">
                      {dateLocale(livre.termine_le).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Carte>
        )}
      </div>
    </>
  )
}

function pointSerie(
  point: Statistiques['serie'][number],
  vue: VueStatistiques,
  mesure: 'minutes' | 'pages',
) {
  if (vue === 'annee') {
    const mois = dateLocale(`${point.cle}-01`)
    return {
      cle: point.cle,
      etiquette: formatMoisCourt.format(mois).replace('.', ''),
      libelle: formatMoisLong.format(mois),
      valeur: point[mesure],
    }
  }
  const jour = dateLocale(point.cle)
  const numero = jour.getDate()

  return {
    cle: point.cle,
    etiquette:
      vue === 'semaine'
        ? (JOURS[jour.getDay()] ?? '')
        : numero === 1 || numero % 5 === 0
          ? String(numero)
          : '',
    libelle: jourCalendaire(point.cle),
    valeur: point[mesure],
  }
}

function LivresLesPlusLus({ stats }: { stats: Statistiques }) {
  const maximum = Math.max(1, ...stats.livres.map((livre) => livre.minutes))

  return (
    <Carte titre="Livres les plus lus">
      <ol className="flex flex-col">
        {stats.livres.map((livre) => (
          <li
            key={livre.id}
            className="flex items-center gap-4 border-b border-ligne py-3 first:pt-0"
          >
            <Couverture livre={livre} largeur={40} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="truncate font-semibold">{livre.titre}</p>
              <div aria-hidden="true" className="h-[3px] bg-piste">
                <div
                  className="h-full rounded-r-sm bg-encre"
                  style={{ width: `${(livre.minutes / maximum) * 100}%` }}
                />
              </div>
              <p className="text-[13px] text-encre-douce">
                {dureeLisible(livre.minutes)} · {livre.pages} p. · {livre.seances}{' '}
                {livre.seances > 1 ? 'séances' : 'séance'}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Carte>
  )
}
