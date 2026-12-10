import { History } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Carte } from '@/components/ui/Carte'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Pagination } from '@/components/ui/Filtres'
import { dateLongue } from '@/lib/format'
import { useHistorique } from '../api'
import { LIBELLES_EXERCICE } from '../libelles'

/** Historique : chiffres de la semaine, mots appris, révisions passées. */
export function HistoriqueRevisions() {
  const [page, setPage] = useState(1)
  const historique = useHistorique(page)

  if (historique.isPending) return <SqueletteListe libelle="Chargement de l’historique…" />
  if (historique.isError) {
    return (
      <ErreurChargement
        message={historique.error.message}
        onReessayer={() => void historique.refetch()}
      />
    )
  }

  const { data, meta, resume } = historique.data
  if (meta.total === 0) {
    return (
      <EtatVide icone={History} titre="Aucune révision pour l’instant">
        Vos révisions et les mots que vous maîtrisez apparaîtront ici.
      </EtatVide>
    )
  }

  const taux =
    resume.revisions_7_jours > 0
      ? Math.round((resume.reussies_7_jours / resume.revisions_7_jours) * 100)
      : null

  return (
    <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Carte titre="Révisions" aparte={meta.total}>
        <ol className="cascade">
          {data.map((revision) => (
            <li
              key={revision.id}
              className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-t border-ligne py-3.5 first:border-t-0 first:pt-0"
            >
              <p className="min-w-0">
                <span className="text-lg font-semibold">
                  {revision.mot?.supprime || !revision.mot ? (
                    <span className="text-encre-douce line-through">
                      {revision.mot?.mot ?? '—'}
                    </span>
                  ) : (
                    <Link to={`/vocabulaire/${revision.mot.id}/modifier`} className="text-encre">
                      {revision.mot.mot}
                    </Link>
                  )}
                </span>
                <span className="ml-3 text-[15px] text-encre-douce">
                  {LIBELLES_EXERCICE[revision.type_exercice]}
                </span>
              </p>
              <span
                className={
                  revision.reussie
                    ? 'bg-surligneur px-1.5 etiquette text-encre'
                    : 'etiquette text-accent'
                }
              >
                {revision.reussie ? 'Réussi' : 'À revoir'}
              </span>
              <span className="etiquette text-encre-douce">
                {dateLongue(revision.revisee_le)} · niveau {revision.niveau_avant} →{' '}
                {revision.niveau_apres}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <Pagination page={meta.current_page} derniere={meta.last_page} onPage={setPage} />
        </div>
      </Carte>

      <div className="flex flex-col gap-11">
        <Carte titre="Sept derniers jours">
          <dl className="grid grid-cols-2 gap-6">
            <div className="flex flex-col-reverse gap-1">
              <dt className="etiquette text-encre-douce">révisions</dt>
              <dd className="titre-display text-5xl">{resume.revisions_7_jours}</dd>
            </div>
            <div className="flex flex-col-reverse gap-1">
              <dt className="etiquette text-encre-douce">de réussite</dt>
              <dd className="titre-display text-5xl">{taux === null ? '—' : `${taux} %`}</dd>
            </div>
          </dl>
        </Carte>
        <Carte titre="Mots appris" aparte={resume.mots_maitrises}>
          {resume.appris_recemment.length === 0 ? (
            <p className="text-encre-douce">
              Un mot est maîtrisé après cinq révisions réussies, espacées dans le temps.
            </p>
          ) : (
            <ul>
              {resume.appris_recemment.map((mot) => (
                <li
                  key={mot.id}
                  className="flex items-baseline justify-between gap-3 border-t border-ligne py-2.5 first:border-t-0 first:pt-0"
                >
                  <span className="font-semibold">{mot.mot}</span>
                  {mot.maitrise_le && (
                    <span className="etiquette text-encre-douce">
                      {dateLongue(mot.maitrise_le)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Carte>
      </div>
    </div>
  )
}
