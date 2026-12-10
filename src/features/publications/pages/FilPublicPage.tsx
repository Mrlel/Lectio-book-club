import { Bookmark } from 'lucide-react'
import { BoutonLien } from '@/components/ui/Bouton'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { FilPublications } from '../components/FilPublications'

/** Espace public : les publications de tous les lecteurs connectés. */
export function FilPublicPage() {
  return (
    <>
      <EnTetePage
        titre="Fil des lecteurs"
        sousTitre="Ce que les lecteurs de Lectorum partagent avec tous. Pour un cercle plus intime, passez par vos communautés."
        actions={
          <BoutonLien
            to="/favoris"
            variante="secondaire"
            icone={<Bookmark aria-hidden="true" className="size-4.5" strokeWidth={1.6} />}
          >
            Mes favoris
          </BoutonLien>
        }
      />
      <FilPublications espace={null} />
    </>
  )
}
