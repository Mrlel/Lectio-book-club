import { useId, useState } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ZoneTexte } from '@/components/ui/Champ'
import { Modale } from '@/components/ui/Modale'
import type { MotifSignalement } from '@/types/api'
import type { Espace } from '../api'
import { useSignaler } from '../api'
import { MOTIFS_SIGNALEMENT } from '../libelles'

/** Signaler une publication ou un commentaire aux modérateurs. */
export function ModaleSignalement({
  espace,
  cible,
  onFermer,
}: {
  espace: Espace
  cible: { type: 'posts' | 'comments'; id: string } | null
  onFermer: () => void
}) {
  const signalement = useSignaler(espace)
  const id = useId()
  const [motif, setMotif] = useState<MotifSignalement>('spam')
  const [details, setDetails] = useState('')

  const fermer = () => {
    setMotif('spam')
    setDetails('')
    signalement.reset()
    onFermer()
  }

  return (
    <Modale
      ouverte={cible !== null}
      onFermer={fermer}
      titre={cible?.type === 'comments' ? 'Signaler ce commentaire' : 'Signaler cette publication'}
      description="Les modérateurs de l’espace examineront le contenu. L’auteur ne saura pas qui l’a signalé."
      actions={
        signalement.isSuccess ? (
          <Bouton onClick={fermer}>Fermer</Bouton>
        ) : (
          <>
            <Bouton variante="secondaire" onClick={fermer}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={signalement.isPending}
              onClick={() =>
                cible &&
                signalement.mutate({
                  cible: cible.type,
                  id: cible.id,
                  motif,
                  details: details.trim() || null,
                })
              }
            >
              Signaler
            </Bouton>
          </>
        )
      }
    >
      {signalement.isSuccess ? (
        <Alerte ton="succes">{signalement.data}</Alerte>
      ) : (
        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold">Motif</legend>
            {MOTIFS_SIGNALEMENT.map((option) => (
              <label key={option.motif} className="flex min-h-10 items-center gap-3">
                <input
                  type="radio"
                  name={`${id}-motif`}
                  value={option.motif}
                  checked={motif === option.motif}
                  onChange={() => setMotif(option.motif)}
                  className="size-4.5 accent-accent"
                />
                {option.libelle}
              </label>
            ))}
          </fieldset>
          <ZoneTexte
            libelle="Précisions"
            facultatif={motif !== 'autre'}
            maxLength={1000}
            rows={3}
            value={details}
            onChange={(evenement) => setDetails(evenement.target.value)}
          />
          {signalement.isError && <Alerte ton="erreur">{signalement.error.message}</Alerte>}
        </div>
      )}
    </Modale>
  )
}
