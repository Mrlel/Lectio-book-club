import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { ChampTexte } from '@/components/ui/Champ'
import { Modale } from '@/components/ui/Modale'
import { normaliserErreur } from '@/lib/http'
import { pluriel } from '@/lib/format'
import { useCategoriesNotes, useCreerCategorie, useSupprimerCategorie } from '../api'

/** Classements personnels des notes : ajout et suppression (les notes restent). */
export function GestionCategories({
  ouverte,
  onFermer,
}: {
  ouverte: boolean
  onFermer: () => void
}) {
  const categories = useCategoriesNotes()
  const creation = useCreerCategorie()
  const suppression = useSupprimerCategorie()
  const [nom, setNom] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)

  const ajouter = (evenement: FormEvent) => {
    evenement.preventDefault()
    if (!nom.trim()) return
    setErreur(null)
    creation.mutate(
      { nom: nom.trim() },
      {
        onSuccess: () => setNom(''),
        onError: (e) => {
          const erreurApi = normaliserErreur(e)
          setErreur(erreurApi.erreurs.nom?.[0] ?? erreurApi.message)
        },
      },
    )
  }

  return (
    <Modale
      ouverte={ouverte}
      onFermer={onFermer}
      titre="Mes classements"
      description="Rangez vos notes à votre manière : un club, un cours, un thème. Supprimer un classement conserve ses notes."
    >
      <form onSubmit={ajouter} className="flex items-end gap-3">
        <ChampTexte
          libelle="Nouveau classement"
          classeConteneur="flex-1"
          maxLength={60}
          value={nom}
          onChange={(evenement) => setNom(evenement.target.value)}
          erreur={erreur ?? undefined}
        />
        <Bouton type="submit" enCours={creation.isPending}>
          Ajouter
        </Bouton>
      </form>
      {suppression.isError && <Alerte ton="erreur">{suppression.error.message}</Alerte>}
      <ul>
        {categories.data?.map((categorie) => (
          <li key={categorie.id} className="flex items-center gap-3 border-t border-ligne py-2.5">
            <span className="flex-1 font-medium">{categorie.nom}</span>
            <span className="etiquette text-encre-douce">
              {pluriel(categorie.nombre_notes, 'note')}
            </span>
            <button
              type="button"
              onClick={() => suppression.mutate(categorie.id)}
              aria-label={`Supprimer le classement ${categorie.nom}`}
              className="flex size-11 items-center justify-center text-encre-douce hover:text-accent"
            >
              <Trash2 aria-hidden="true" className="size-4.5" />
            </button>
          </li>
        ))}
        {categories.data?.length === 0 && (
          <li className="border-t border-ligne py-3 text-encre-douce">
            Aucun classement pour l’instant.
          </li>
        )}
      </ul>
    </Modale>
  )
}
