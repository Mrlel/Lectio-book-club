import { CalendarX, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { SqueletteFormulaire, SquelettePage } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { jourCalendaire } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import type { Seance } from '@/types/api'
import { useModifierSeance, useSeance, useSupprimerSeance } from '../api'
import { FormulaireSeance } from '../components/FormulaireSeance'

export function ModifierSeancePage() {
  const { id = '' } = useParams()
  const { data: seance, isPending, isError, error, refetch } = useSeance(id)

  if (isPending)
    return (
      <SquelettePage>
        <SqueletteFormulaire champs={6} />
      </SquelettePage>
    )

  if (
    (isError && error instanceof ErreurApi && error.estIntrouvable) ||
    (seance && !seance.est_auteur)
  ) {
    return (
      <EtatVide
        icone={CalendarX}
        titre="Séance introuvable"
        actions={<BoutonLien to="/carnets">Mes carnets</BoutonLien>}
      >
        Elle n’existe pas, a été supprimée, ou ne vous appartient pas.
      </EtatVide>
    )
  }

  if (isError)
    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />

  return <Edition seance={seance} />
}

function Edition({ seance }: { seance: Seance }) {
  const navigate = useNavigate()
  const modification = useModifierSeance(seance.id)
  const suppression = useSupprimerSeance(seance.id)
  const [confirmation, setConfirmation] = useState(false)
  const retour = `/carnets/${seance.carnet?.id ?? ''}`

  return (
    <>
      <EnTetePage
        titre="Modifier la séance"
        sousTitre={`${seance.livre.titre} — ${jourCalendaire(seance.date_lecture)}`}
        actions={
          <Bouton
            variante="fantome"
            icone={<Trash2 aria-hidden="true" className="size-4.5" />}
            onClick={() => setConfirmation(true)}
          >
            Supprimer
          </Bouton>
        }
      />
      <FormulaireSeance
        seance={seance}
        enCours={modification.isPending}
        libelleEnvoi="Enregistrer"
        onAnnuler={() => void navigate(retour)}
        onEnvoyer={async (carnetId, donnees) => {
          await modification.mutateAsync(donnees)
          await navigate(`/carnets/${carnetId}`)
        }}
      />

      <Modale
        ouverte={confirmation}
        onFermer={() => setConfirmation(false)}
        titre="Supprimer cette séance ?"
        description="Le suivi du livre (page actuelle, statut) reste tel quel ; vous pourrez l’ajuster sur sa fiche."
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setConfirmation(false)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={suppression.isPending}
              onClick={() =>
                suppression.mutate(undefined, { onSuccess: () => void navigate(retour) })
              }
            >
              Supprimer
            </Bouton>
          </>
        }
      >
        {suppression.isError && <Alerte ton="erreur">{suppression.error.message}</Alerte>}
      </Modale>
    </>
  )
}
