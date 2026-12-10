import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { CaseACocher, ChampTexte, ListeDeroulante } from '@/components/ui/Champ'
import { Modale } from '@/components/ui/Modale'
import { dateIso } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import type { Objectif, PeriodeObjectif, TypeObjectif } from '@/types/api'
import type { DonneesObjectif } from '../api'
import { useCreerObjectif, useModifierObjectif } from '../api'
import { PERIODES_OBJECTIF, phraseObjectif, TYPES_OBJECTIF } from '../libelles'

/**
 * Création d'un objectif (éventuellement prérempli par une suggestion) ou
 * modification d'un objectif existant : type et période ne changent pas,
 * pour que l'historique garde son sens. À monter avec une `key` par cible.
 */
export function ModaleObjectif({
  ouverte,
  onFermer,
  objectif,
  suggestion,
}: {
  ouverte: boolean
  onFermer: () => void
  objectif?: Objectif | undefined
  suggestion?: DonneesObjectif | undefined
}) {
  const idFormulaire = useId()
  const creation = useCreerObjectif()
  const modification = useModifierObjectif()
  const envoi = objectif ? modification : creation
  const depart = objectif ?? suggestion
  const [type, setType] = useState<TypeObjectif>(depart?.type ?? 'minutes')
  const [periode, setPeriode] = useState<PeriodeObjectif>(depart?.periode ?? 'jour')
  const [cible, setCible] = useState(String(depart?.valeur_cible ?? 20))
  const [dateFin, setDateFin] = useState(objectif?.date_fin ?? '')
  const [rappel, setRappel] = useState(objectif?.rappel_actif ?? false)

  const erreurs = envoi.error instanceof ErreurApi ? envoi.error.erreurs : {}
  const erreur = (champ: string) => erreurs[champ]?.[0]
  const nombre = Number(cible)
  const valide = Number.isInteger(nombre) && nombre >= 1 && nombre <= 100000

  const fermer = () => {
    creation.reset()
    modification.reset()
    onFermer()
  }

  const enregistrer = (evenement: FormEvent) => {
    evenement.preventDefault()
    const communes = { valeur_cible: nombre, date_fin: dateFin || null, rappel_actif: rappel }
    if (objectif) {
      modification.mutate({ id: objectif.id, ...communes }, { onSuccess: fermer })
    } else {
      creation.mutate({ type, periode, ...communes }, { onSuccess: fermer })
    }
  }

  return (
    <Modale
      ouverte={ouverte}
      onFermer={fermer}
      titre={objectif ? 'Modifier l’objectif' : 'Nouvel objectif'}
      description={
        objectif
          ? `${TYPES_OBJECTIF[objectif.type].libelle}, ${PERIODES_OBJECTIF[objectif.periode].par}. Les périodes passées gardent leur ancienne cible.`
          : 'Les progrès se calculent tout seuls, à partir de vos séances, de vos livres terminés et de vos mots.'
      }
      actions={
        <>
          <Bouton variante="secondaire" onClick={fermer}>
            Annuler
          </Bouton>
          <Bouton type="submit" form={idFormulaire} enCours={envoi.isPending} disabled={!valide}>
            {objectif ? 'Enregistrer' : 'Me fixer cet objectif'}
          </Bouton>
        </>
      }
    >
      <form id={idFormulaire} onSubmit={enregistrer} noValidate className="flex flex-col gap-5">
        {!objectif && (
          <div className="grid gap-4 sm:grid-cols-2">
            <ListeDeroulante
              libelle="Ce que je mesure"
              value={type}
              erreur={erreur('type')}
              onChange={(evenement) => setType(evenement.target.value as TypeObjectif)}
            >
              {Object.entries(TYPES_OBJECTIF).map(([code, { libelle }]) => (
                <option key={code} value={code}>
                  {libelle}
                </option>
              ))}
            </ListeDeroulante>
            <ListeDeroulante
              libelle="Sur quelle période"
              value={periode}
              erreur={erreur('periode')}
              onChange={(evenement) => setPeriode(evenement.target.value as PeriodeObjectif)}
            >
              {Object.entries(PERIODES_OBJECTIF).map(([code, { libelle }]) => (
                <option key={code} value={code}>
                  {libelle}
                </option>
              ))}
            </ListeDeroulante>
          </div>
        )}

        <ChampTexte
          libelle={`Objectif (${TYPES_OBJECTIF[type].unite(2)})`}
          type="number"
          inputMode="numeric"
          min={1}
          max={100000}
          step={1}
          value={cible}
          erreur={erreur('valeur_cible')}
          aide={
            valide ? `Soit ${phraseObjectif({ type, periode, valeur_cible: nombre })}.` : undefined
          }
          onChange={(evenement) => setCible(evenement.target.value)}
        />

        <ChampTexte
          libelle="Jusqu’au"
          type="date"
          facultatif
          min={dateIso()}
          value={dateFin}
          erreur={erreur('date_fin')}
          aide="Sans date, l’objectif se renouvelle à chaque période."
          onChange={(evenement) => setDateFin(evenement.target.value)}
        />

        <CaseACocher
          libelle="Me rappeler cet objectif"
          description="Un rappel dans Lectorum si je prends du retard."
          checked={rappel}
          onChange={(evenement) => setRappel(evenement.target.checked)}
        />

        {(erreur('actif') ?? (envoi.isError && Object.keys(erreurs).length === 0)) && (
          <Alerte ton="erreur">{erreur('actif') ?? envoi.error?.message}</Alerte>
        )}
      </form>
    </Modale>
  )
}
