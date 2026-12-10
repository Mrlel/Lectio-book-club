import { NotebookText } from 'lucide-react'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SqueletteListe } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { useContenusCommunaute } from '@/features/notes/api'
import { LigneCitation, LigneNote } from '@/features/notes/components/LigneNote'
import { useCommunauteCourante } from '../contexte'

/** Notes et citations que les membres ont partagées avec la communauté. */
export function NotesCommunautePage() {
  const communaute = useCommunauteCourante()
  const { notes, citations } = useContenusCommunaute(communaute.slug)

  if (notes.isPending || citations.isPending)
    return <SqueletteListe libelle="Chargement des notes…" />
  if (notes.isError || citations.isError) {
    return (
      <ErreurChargement
        message={(notes.error ?? citations.error)?.message ?? ''}
        onReessayer={() => {
          void notes.refetch()
          void citations.refetch()
        }}
      />
    )
  }

  if (notes.data.data.length === 0 && citations.data.data.length === 0) {
    return (
      <EtatVide
        icone={NotebookText}
        titre="Rien de partagé pour l’instant"
        actions={
          <BoutonLien to="/notes" variante="secondaire">
            Mes notes
          </BoutonLien>
        }
      >
        Choisissez « {communaute.nom} » dans « Qui peut la lire ? » pour partager une note ou une
        citation avec ses membres.
      </EtatVide>
    )
  }

  return (
    <div className="flex flex-col gap-11">
      {notes.data.data.length > 0 && (
        <Carte titre="Notes partagées" aparte={notes.data.meta.total}>
          <ul className="cascade">
            {notes.data.data.map((note) => (
              <li key={note.id}>
                <LigneNote note={note} avecLivre />
              </li>
            ))}
          </ul>
        </Carte>
      )}
      {citations.data.data.length > 0 && (
        <Carte titre="Citations partagées" aparte={citations.data.meta.total}>
          <ul className="cascade">
            {citations.data.data.map((citation) => (
              <li key={citation.id}>
                <LigneCitation citation={citation} avecLivre />
              </li>
            ))}
          </ul>
        </Carte>
      )}
    </div>
  )
}
