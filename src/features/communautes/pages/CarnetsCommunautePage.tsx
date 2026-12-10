import { NotebookPen } from 'lucide-react'
import { BoutonLien } from '@/components/ui/Bouton'
import { SqueletteCartes } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { useCarnetsCommunaute } from '@/features/carnets/api'
import { CarteCarnet } from '@/features/carnets/components/CarteCarnet'
import { useCommunauteCourante } from '../contexte'

/** Carnets que les membres ont choisi de partager avec la communauté. */
export function CarnetsCommunautePage() {
  const communaute = useCommunauteCourante()
  const { data, isPending, isError, error, refetch } = useCarnetsCommunaute(communaute.slug)

  if (isPending) return <SqueletteCartes libelle="Chargement des carnets…" />
  if (isError)
    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />

  if (data.length === 0) {
    return (
      <EtatVide
        icone={NotebookPen}
        titre="Aucun carnet partagé"
        actions={
          <BoutonLien to="/carnets" variante="secondaire">
            Mes carnets
          </BoutonLien>
        }
      >
        Partagez l’un de vos carnets avec {communaute.nom} pour que ses membres suivent vos
        lectures.
      </EtatVide>
    )
  }

  return (
    <ul className="cascade grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-8 gap-y-11">
      {data.map((carnet) => (
        <li key={carnet.id}>
          <CarteCarnet carnet={carnet} />
        </li>
      ))}
    </ul>
  )
}
