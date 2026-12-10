import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Carte } from '@/components/ui/Carte'
import { EnTetePage } from '@/components/ui/EnTetePage'
import { useCreerMot } from '../api'
import { FormulaireMot } from '../components/FormulaireMot'

/**
 * Nouveau mot ; « ?livre=…&seance=… » le rattache à une séance (lien depuis
 * une séance). « Enregistrer et continuer » enchaîne les mots d'une lecture.
 */
export function NouveauMotPage() {
  const [parametres] = useSearchParams()
  const navigate = useNavigate()
  const creation = useCreerMot()
  const [ajoute, setAjoute] = useState<string | null>(null)
  const [formulaire, setFormulaire] = useState(0)
  const livre = parametres.get('livre') ?? undefined
  const seance = parametres.get('seance') ?? undefined

  return (
    <>
      <EnTetePage
        surtitre="Vocabulaire"
        titre="Nouveau mot"
        sousTitre="Un mot rencontré en lisant : vous le réviserez au bon moment."
      />
      <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          {ajoute && (
            <Alerte ton="succes">
              « {ajoute} » ajouté. Vous pouvez noter le mot suivant de la même lecture.
            </Alerte>
          )}
          <FormulaireMot
            key={formulaire}
            livreInitial={livre}
            seanceInitiale={seance}
            enCours={creation.isPending}
            libelleEnvoi="Enregistrer le mot"
            onAnnuler={() => void navigate('/vocabulaire')}
            onEnvoyer={async (donnees) => {
              const mot = await creation.mutateAsync(donnees)
              if (seance) {
                // Depuis une séance : on enchaîne les mots de la même lecture.
                setAjoute(mot.mot)
                setFormulaire((n) => n + 1)
                window.scrollTo({ top: 0 })
              } else {
                await navigate('/vocabulaire')
              }
            }}
          />
        </div>
        <Carte titre="Conseil">
          <p className="font-lecture text-lg leading-relaxed">
            Écrivez la définition <mark>avec vos mots</mark> et gardez la phrase où vous l’avez
            rencontré : c’est ce qui le fixe en mémoire. Le mot est à revoir dès aujourd’hui, puis
            de moins en moins souvent.
          </p>
        </Carte>
      </div>
    </>
  )
}
