import { ArrowLeft, CircleCheck, CircleDashed, Target } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Histogramme } from '@/components/ui/Histogramme'
import { SqueletteListe } from '@/components/ui/Squelette'
import { dateLongue } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import type { PeriodeObjectif } from '@/types/api'
import { useObjectif } from '../api'
import { EtatObjectif } from '../components/EtatObjectif'
import { JaugeObjectif } from '../components/CarteObjectif'
import {
  dateLocale,
  libellePeriode,
  phraseObjectif,
  TYPES_OBJECTIF,
  valeurLisible,
} from '../libelles'

const formatJourCourt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const formatMoisCourt = new Intl.DateTimeFormat('fr-FR', { month: 'short' })

function etiquette(periode: PeriodeObjectif, debut: string): string {
  const date = dateLocale(debut)
  switch (periode) {
    case 'jour':
      return String(date.getDate())
    case 'semaine':
      return formatJourCourt.format(date)
    case 'mois':
      return formatMoisCourt.format(date)
    case 'annee':
      return String(date.getFullYear())
  }
}

/** Un objectif : sa période en cours et son historique. */
export function ObjectifPage() {
  const { id = '' } = useParams()
  const requete = useObjectif(id)

  if (requete.isPending) return <SqueletteListe libelle="Chargement de l’objectif…" />
  if (requete.isError) {
    if (requete.error instanceof ErreurApi && requete.error.statut === 404) {
      return (
        <EtatVide
          icone={Target}
          titre="Objectif introuvable"
          actions={<BoutonLien to="/objectifs">Mes objectifs</BoutonLien>}
        >
          Il a peut-être été supprimé.
        </EtatVide>
      )
    }
    return (
      <ErreurChargement
        message={requete.error.message}
        onReessayer={() => void requete.refetch()}
      />
    )
  }

  const objectif = requete.data
  const historique = [...(objectif.historique ?? [])].reverse()
  const atteintes = historique.filter((periode) => periode.atteint).length
  const format = (valeur: number) => valeurLisible(objectif.type, valeur)

  return (
    <>
      <Link to="/objectifs" className="inline-flex items-center gap-1.5 self-start text-[14px]">
        <ArrowLeft aria-hidden="true" className="size-4" /> Mes objectifs
      </Link>
      <EnTetePage
        titre={phraseObjectif(objectif)}
        sousTitre={`${TYPES_OBJECTIF[objectif.type].libelle} · depuis le ${dateLongue(objectif.date_debut)}${objectif.date_fin ? `, jusqu’au ${dateLongue(objectif.date_fin)}` : ''}`}
      />

      <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Carte titre="Période en cours">
          <div className="flex flex-col gap-4">
            <JaugeObjectif objectif={objectif} />
            <EtatObjectif objectif={objectif} />
            {historique.length > 1 && (
              <p className="text-encre-douce">
                Atteint{' '}
                <span className="font-semibold text-encre">
                  {atteintes} fois sur {historique.length}
                </span>{' '}
                depuis sa création.
              </p>
            )}
          </div>
        </Carte>

        <Carte
          titre="Historique"
          aparte={`${historique.length} période${historique.length > 1 ? 's' : ''}`}
        >
          <div className="flex flex-col gap-8">
            <Histogramme
              titre={`Historique : ${phraseObjectif(objectif)}`}
              libelleValeur="Réalisé"
              format={format}
              points={historique.map((periode) => ({
                cle: periode.debut,
                etiquette: etiquette(objectif.periode, periode.debut),
                libelle: libellePeriode(objectif.periode, periode.debut, periode.fin),
                valeur: periode.valeur,
                cible: periode.cible,
              }))}
            />
            <ol className="flex flex-col">
              {[...historique].reverse().map((periode) => (
                <li
                  key={periode.debut}
                  className="flex items-center justify-between gap-4 border-t border-ligne py-2.5"
                >
                  <span className="flex items-center gap-2">
                    {periode.atteint ? (
                      <CircleCheck aria-label="Atteint" className="size-4 text-accent" />
                    ) : (
                      <CircleDashed aria-label="Non atteint" className="size-4 text-encre-douce" />
                    )}
                    <span className="first-letter:uppercase">
                      {libellePeriode(objectif.periode, periode.debut, periode.fin)}
                    </span>
                  </span>
                  <span className="font-mono text-[13px] text-encre-douce">
                    {format(periode.valeur)} / {format(periode.cible)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </Carte>
      </div>
    </>
  )
}
