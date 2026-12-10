import { ArrowLeft, MessageSquareOff } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ErreurApi } from '@/lib/http'
import { usePublication } from '../api'
import { CartePublication } from '../components/CartePublication'
import { FilCommentaires } from '../components/FilCommentaires'

/** Une publication et ses commentaires (« /fil/:id » ou dans une communauté). */
export function PublicationPage() {
  const { slug, id = '' } = useParams()
  const espace = slug ?? null
  const publication = usePublication(espace, id)
  const retour = espace ? `/communautes/${espace}` : '/fil'

  if (publication.isPending)
    return <SqueletteListe avecVignette libelle="Chargement de la publication…" />
  if (publication.isError) {
    if (publication.error instanceof ErreurApi && [403, 404].includes(publication.error.statut)) {
      return (
        <EtatVide
          icone={MessageSquareOff}
          titre="Publication introuvable"
          actions={<BoutonLien to={retour}>Revenir au fil</BoutonLien>}
        >
          Elle a peut-être été supprimée ou masquée.
        </EtatVide>
      )
    }
    return (
      <ErreurChargement
        message={publication.error.message}
        onReessayer={() => void publication.refetch()}
      />
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link to={retour} className="inline-flex items-center gap-1.5 self-start text-[14px]">
        <ArrowLeft aria-hidden="true" className="size-4" /> Revenir au fil
      </Link>
      <CartePublication publication={publication.data} espace={espace} detail />
      <FilCommentaires publication={publication.data} espace={espace} />
    </div>
  )
}
