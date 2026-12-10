import { ChartColumn, Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { SqueletteListe } from '@/components/ui/Squelette'
import type { Objectif } from '@/types/api'
import type { DonneesObjectif } from '../api'
import { useObjectifs } from '../api'
import { CarteObjectif } from '../components/CarteObjectif'
import { ModaleObjectif } from '../components/ModaleObjectif'
import { phraseObjectif, SUGGESTIONS } from '../libelles'

/** Mes objectifs : en cours, en pause, terminés. */
export function ObjectifsPage() {
  const objectifs = useObjectifs()
  const [modale, setModale] = useState<{ cle: string; suggestion?: DonneesObjectif } | null>(null)
  const liste = objectifs.data ?? []
  const enCours = liste.filter((objectif) => objectif.actif && !objectif.termine)
  const enPause = liste.filter((objectif) => !objectif.actif && !objectif.termine)
  const termines = liste.filter((objectif) => objectif.termine)
  // Suggestions encore libres (un seul objectif actif par type et période).
  const suggestions = SUGGESTIONS.filter(
    (suggestion) =>
      !enCours.some((o) => o.type === suggestion.type && o.periode === suggestion.periode),
  )

  return (
    <>
      <EnTetePage
        titre="Mes objectifs"
        sousTitre="Fixez-vous un rythme : vos progrès se calculent à partir de vos séances, de vos livres terminés et de vos mots."
        actions={
          <>
            <BoutonLien
              to="/statistiques"
              variante="secondaire"
              icone={<ChartColumn aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
            >
              Mes statistiques
            </BoutonLien>
            <Bouton
              icone={<Plus aria-hidden="true" className="size-4.5" />}
              onClick={() => setModale({ cle: 'nouveau' })}
            >
              Nouvel objectif
            </Bouton>
          </>
        }
      />

      {objectifs.isPending ? (
        <SqueletteListe libelle="Chargement des objectifs…" />
      ) : objectifs.isError ? (
        <ErreurChargement
          message={objectifs.error.message}
          onReessayer={() => void objectifs.refetch()}
        />
      ) : liste.length === 0 ? (
        <EtatVide icone={Target} titre="Aucun objectif pour l’instant">
          <span className="flex flex-col items-center gap-4">
            Choisissez une idée ci-dessous, ou composez le vôtre.
            <Suggestions
              suggestions={suggestions}
              onChoisir={(suggestion) => setModale({ cle: phraseObjectif(suggestion), suggestion })}
            />
          </span>
        </EtatVide>
      ) : (
        <div className="flex flex-col gap-14">
          <Section titre="En cours" objectifs={enCours} />
          {enCours.length > 0 && suggestions.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="etiquette text-encre-douce">Autres idées</p>
              <Suggestions
                suggestions={suggestions}
                onChoisir={(suggestion) =>
                  setModale({ cle: phraseObjectif(suggestion), suggestion })
                }
              />
            </div>
          )}
          <Section titre="En pause" objectifs={enPause} />
          <Section titre="Terminés" objectifs={termines} />
        </div>
      )}

      {modale && (
        <ModaleObjectif
          key={modale.cle}
          ouverte
          suggestion={modale.suggestion}
          onFermer={() => setModale(null)}
        />
      )}
    </>
  )
}

function Section({ titre, objectifs }: { titre: string; objectifs: Objectif[] }) {
  if (objectifs.length === 0) return null

  return (
    <section aria-label={titre} className="flex flex-col gap-5">
      <h2 className="titre-display text-[28px]">{titre}</h2>
      <div className="cascade grid gap-x-12 gap-y-10 md:grid-cols-2">
        {objectifs.map((objectif) => (
          <CarteObjectif key={objectif.id} objectif={objectif} />
        ))}
      </div>
    </section>
  )
}

function Suggestions({
  suggestions,
  onChoisir,
}: {
  suggestions: DonneesObjectif[]
  onChoisir: (suggestion: DonneesObjectif) => void
}) {
  return (
    <span className="flex flex-wrap justify-center gap-2">
      {suggestions.map((suggestion) => (
        <Bouton
          key={phraseObjectif(suggestion)}
          variante="secondaire"
          className="min-h-10 px-3.5 text-sm"
          onClick={() => onChoisir(suggestion)}
        >
          {phraseObjectif(suggestion)}
        </Bouton>
      ))}
    </span>
  )
}
