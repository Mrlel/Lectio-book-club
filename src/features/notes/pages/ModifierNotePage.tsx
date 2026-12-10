import { NotebookText, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { SqueletteFormulaire, SquelettePage } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { ErreurApi } from '@/lib/http'
import {
  useCitation,
  useModifierCitation,
  useModifierNote,
  useNote,
  useSupprimerCitation,
  useSupprimerNote,
} from '../api'
import { FormulaireCitation } from '../components/FormulaireCitation'
import { FormulaireNote } from '../components/FormulaireNote'

/** Modifier ou supprimer une note (« /notes/:id/modifier »). */
export function ModifierNotePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const requete = useNote(id)
  const modification = useModifierNote(id)
  const suppression = useSupprimerNote(id)

  return (
    <Edition
      nature="note"
      requete={requete}
      suppression={suppression}
      retour="/notes"
      rendu={(note) => (
        <FormulaireNote
          note={note}
          enCours={modification.isPending}
          libelleEnvoi="Enregistrer"
          onAnnuler={() => void navigate('/notes')}
          onEnvoyer={async (donnees) => {
            await modification.mutateAsync(donnees)
            await navigate('/notes')
          }}
        />
      )}
    />
  )
}

/** Modifier ou supprimer une citation (« /citations/:id/modifier »). */
export function ModifierCitationPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const requete = useCitation(id)
  const modification = useModifierCitation(id)
  const suppression = useSupprimerCitation(id)
  const retour = '/notes?onglet=citations'

  return (
    <Edition
      nature="citation"
      requete={requete}
      suppression={suppression}
      retour={retour}
      rendu={(citation) => (
        <FormulaireCitation
          citation={citation}
          enCours={modification.isPending}
          libelleEnvoi="Enregistrer"
          onAnnuler={() => void navigate(retour)}
          onEnvoyer={async (donnees) => {
            await modification.mutateAsync(donnees)
            await navigate(retour)
          }}
        />
      )}
    />
  )
}

interface Requete<T> {
  data: T | undefined
  isPending: boolean
  isError: boolean
  error: Error | null
  refetch: () => unknown
}

function Edition<T extends { est_auteur: boolean; livre: { titre: string } }>({
  nature,
  requete,
  suppression,
  retour,
  rendu,
}: {
  nature: 'note' | 'citation'
  requete: Requete<T>
  suppression: {
    mutate: (v: undefined, o: { onSuccess: () => void }) => void
    isPending: boolean
    isError: boolean
    error: Error | null
  }
  retour: string
  rendu: (contenu: T) => React.ReactNode
}) {
  const navigate = useNavigate()
  const [confirmation, setConfirmation] = useState(false)
  const libelle = nature === 'note' ? 'la note' : 'la citation'

  if (requete.isPending)
    return (
      <SquelettePage>
        <SqueletteFormulaire />
      </SquelettePage>
    )

  const contenu = requete.data
  if (
    (requete.error instanceof ErreurApi && requete.error.estIntrouvable) ||
    (contenu && !contenu.est_auteur)
  ) {
    return (
      <EtatVide
        icone={NotebookText}
        titre={nature === 'note' ? 'Note introuvable' : 'Citation introuvable'}
        actions={<BoutonLien to={retour}>Mes notes</BoutonLien>}
      >
        Elle n’existe pas, a été supprimée, ou ne vous appartient pas.
      </EtatVide>
    )
  }

  if (requete.isError || !contenu) {
    return (
      <ErreurChargement
        message={requete.error?.message ?? ''}
        onReessayer={() => void requete.refetch()}
      />
    )
  }

  return (
    <>
      <EnTetePage
        surtitre={contenu.livre.titre}
        titre={nature === 'note' ? 'Modifier la note' : 'Modifier la citation'}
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
      <div className="max-w-2xl">{rendu(contenu)}</div>
      <Modale
        ouverte={confirmation}
        onFermer={() => setConfirmation(false)}
        titre={`Supprimer ${libelle} ?`}
        description="Elle disparaîtra aussi des communautés avec lesquelles vous l’avez partagée."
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
        {suppression.isError && <Alerte ton="erreur">{suppression.error?.message}</Alerte>}
      </Modale>
    </>
  )
}
