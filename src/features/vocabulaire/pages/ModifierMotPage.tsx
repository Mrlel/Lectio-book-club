import { BookA, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Badge } from '@/components/ui/Badge'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { SqueletteFormulaire, SquelettePage } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { dateLongue, pluriel } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import { useModifierMot, useMot, useSupprimerMot } from '../api'
import { FormulaireMot } from '../components/FormulaireMot'
import { statutMot } from '../libelles'

/** Modifier ou supprimer un mot (« /vocabulaire/:id/modifier »). */
export function ModifierMotPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const requete = useMot(id)
  const modification = useModifierMot(id)
  const suppression = useSupprimerMot(id)
  const [confirmation, setConfirmation] = useState(false)

  if (requete.isPending)
    return (
      <SquelettePage>
        <SqueletteFormulaire champs={5} />
      </SquelettePage>
    )
  if (requete.isError) {
    if (requete.error instanceof ErreurApi && requete.error.estIntrouvable) {
      return (
        <EtatVide
          icone={BookA}
          titre="Mot introuvable"
          actions={<BoutonLien to="/vocabulaire">Mon vocabulaire</BoutonLien>}
        >
          Il n’existe pas, a été supprimé, ou ne vous appartient pas.
        </EtatVide>
      )
    }

    return (
      <ErreurChargement
        message={requete.error.message}
        onReessayer={() => void requete.refetch()}
      />
    )
  }

  const mot = requete.data
  const statut = statutMot(mot.statut)

  return (
    <>
      <EnTetePage
        surtitre="Vocabulaire"
        titre={mot.mot}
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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ligne pt-4">
        <Badge ton={statut.ton}>{statut.libelle}</Badge>
        <span className="etiquette text-encre-douce">Niveau {mot.niveau_maitrise} / 5</span>
        <span className="etiquette text-encre-douce">
          {pluriel(mot.nombre_revisions, 'révision')}
        </span>
        {mot.prochaine_revision_le && (
          <span className="etiquette text-encre-douce">
            {mot.a_revoir
              ? 'À revoir maintenant'
              : `Prochaine révision le ${dateLongue(mot.prochaine_revision_le)}`}
          </span>
        )}
      </div>
      <div className="max-w-3xl">
        <FormulaireMot
          mot={mot}
          enCours={modification.isPending}
          libelleEnvoi="Enregistrer"
          onAnnuler={() => void navigate('/vocabulaire')}
          onEnvoyer={async (donnees) => {
            await modification.mutateAsync(donnees)
            await navigate('/vocabulaire')
          }}
        />
      </div>
      <Modale
        ouverte={confirmation}
        onFermer={() => setConfirmation(false)}
        titre={`Supprimer « ${mot.mot} » ?`}
        description="Le mot quitte votre vocabulaire et vos révisions ; il reste dans l’historique."
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setConfirmation(false)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={suppression.isPending}
              onClick={() =>
                suppression.mutate(undefined, { onSuccess: () => void navigate('/vocabulaire') })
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
