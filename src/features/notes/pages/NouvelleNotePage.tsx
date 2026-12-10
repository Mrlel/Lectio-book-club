import { useNavigate, useSearchParams } from 'react-router'
import { Carte } from '@/components/ui/Carte'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { Onglets } from '@/components/ui/Onglets'
import { useCreerCitation, useCreerNote } from '../api'
import { FormulaireCitation } from '../components/FormulaireCitation'
import { FormulaireNote } from '../components/FormulaireNote'

/** Nouvelle note ou citation (« ?nature=citation »), éventuellement sur un livre donné. */
export function NouvelleNotePage() {
  const [parametres] = useSearchParams()
  const navigate = useNavigate()
  const citation = parametres.get('nature') === 'citation'
  const creationNote = useCreerNote()
  const creationCitation = useCreerCitation()
  const livre = parametres.get('livre') ?? undefined
  const retour = citation ? '/notes?onglet=citations' : '/notes'

  return (
    <>
      <EnTetePage
        surtitre="Notes"
        titre={citation ? 'Nouvelle citation' : 'Nouvelle note'}
        sousTitre={
          citation
            ? 'Un extrait court et fidèle, attribué à son auteur.'
            : 'Une idée, une question, une critique : privée tant que vous ne la partagez pas.'
        }
      />
      <Onglets
        libelle="Nature"
        onglets={[
          {
            cle: 'note',
            libelle: 'Note',
            lien: `/notes/nouvelle${livre ? `?livre=${livre}` : ''}`,
            actif: !citation,
          },
          {
            cle: 'citation',
            libelle: 'Citation',
            lien: `/notes/nouvelle?nature=citation${livre ? `&livre=${livre}` : ''}`,
            actif: citation,
          },
        ]}
      />
      <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {citation ? (
          <FormulaireCitation
            key="citation"
            livreInitial={livre}
            enCours={creationCitation.isPending}
            libelleEnvoi="Enregistrer la citation"
            onAnnuler={() => void navigate(retour)}
            onEnvoyer={async (donnees) => {
              await creationCitation.mutateAsync(donnees)
              await navigate(retour)
            }}
          />
        ) : (
          <FormulaireNote
            key="note"
            livreInitial={livre}
            enCours={creationNote.isPending}
            libelleEnvoi="Enregistrer la note"
            onAnnuler={() => void navigate(retour)}
            onEnvoyer={async (donnees) => {
              await creationNote.mutateAsync(donnees)
              await navigate(retour)
            }}
          />
        )}
        <Carte titre="Droit d’auteur">
          <p className="font-lecture text-lg leading-relaxed">
            Lectorum sert à garder la trace de vos lectures, pas à reproduire les livres.{' '}
            <mark>Paraphrasez</mark> dans vos notes ; réservez les citations à de courts extraits
            (600 caractères au plus), toujours attribués.
          </p>
        </Carte>
      </div>
    </>
  )
}
