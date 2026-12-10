import { useNavigate, useSearchParams } from 'react-router'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { useCreerSeance } from '../api'
import { FormulaireSeance } from '../components/FormulaireSeance'

/** Nouvelle séance ; « ?carnet= » et « ?livre= » présélectionnent les listes. */
export function NouvelleSeancePage() {
  const [parametres] = useSearchParams()
  const navigate = useNavigate()
  const creation = useCreerSeance()
  const livre = parametres.get('livre')

  return (
    <>
      <EnTetePage titre="Nouvelle séance" sousTitre="Gardez la trace de ce moment de lecture." />
      <FormulaireSeance
        carnetInitial={parametres.get('carnet')}
        livreInitial={livre}
        enCours={creation.isPending}
        libelleEnvoi="Enregistrer la séance"
        onAnnuler={() => void navigate(-1)}
        onEnvoyer={async (carnetId, donnees) => {
          await creation.mutateAsync({ carnetId, donnees })
          // Retour à l'endroit d'où l'on vient : la fiche du livre ou le carnet.
          await navigate(livre ? `/bibliotheque/${livre}` : `/carnets/${carnetId}`)
        }}
      />
    </>
  )
}
