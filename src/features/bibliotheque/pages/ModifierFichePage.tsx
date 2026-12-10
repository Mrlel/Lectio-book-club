import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ImageUp, Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SqueletteFormulaire, SquelettePage } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { appliquerErreursServeur } from '@/lib/formulaires'
import type { EntreeBibliotheque } from '@/types/api'
import { useCouverture, useEntree, useModifierFiche } from '../api'
import { ChampsFiche } from '../components/ChampsFiche'
import { Couverture } from '../components/Couverture'
import { CHAMPS_FICHE, ficheDepuisLivre, schemaFiche, versDonneesFiche } from '../schemas'
import type { ValeursFiche } from '../schemas'

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp']
const TAILLE_MAX = 2 * 1024 * 1024

/** Correction de la fiche globale d'un livre (si l'utilisateur en a le droit). */
export function ModifierFichePage() {
  const { id = '' } = useParams()
  const { data: entree, isPending, isError, error, refetch } = useEntree(id)

  if (isPending)
    return (
      <SquelettePage>
        <SqueletteFormulaire champs={6} />
      </SquelettePage>
    )
  if (isError)
    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />

  const retour = (
    <Link
      to={`/bibliotheque/${entree.id}`}
      className="inline-flex items-center gap-1.5 self-start text-sm"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> {entree.livre.titre}
    </Link>
  )

  if (!entree.peut_modifier_fiche) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {retour}
        <Alerte titre="Fiche partagée">
          D’autres lecteurs ont ce livre dans leur bibliothèque : sa fiche ne peut plus être
          modifiée que par l’administration de Lectorum. Votre suivi de lecture reste modifiable sur
          la fiche du livre.
        </Alerte>
        <BoutonLien to={`/bibliotheque/${entree.id}`} className="self-start">
          Revenir au livre
        </BoutonLien>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {retour}
      <EnTetePage
        titre="Modifier la fiche"
        sousTitre="Vous avez créé cette fiche : vous pouvez la corriger tant qu’aucun autre lecteur ne l’a ajoutée."
      />
      <GestionCouverture entree={entree} />
      <FormulaireModification entree={entree} />
    </div>
  )
}

function FormulaireModification({ entree }: { entree: EntreeBibliotheque }) {
  const navigate = useNavigate()
  const modification = useModifierFiche(entree.id, entree.livre.id)
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null)
  const form = useForm<ValeursFiche>({
    resolver: zodResolver(schemaFiche),
    defaultValues: ficheDepuisLivre(entree.livre),
  })

  const enregistrer = form.handleSubmit(async (valeurs) => {
    setErreurGenerale(null)
    try {
      await modification.mutateAsync(versDonneesFiche(valeurs))
      navigate(`/bibliotheque/${entree.id}`)
    } catch (erreur) {
      setErreurGenerale(appliquerErreursServeur(erreur, form.setError, CHAMPS_FICHE))
    }
  })

  return (
    <form onSubmit={enregistrer} noValidate className="flex flex-col gap-6">
      {erreurGenerale && <Alerte ton="erreur">{erreurGenerale}</Alerte>}
      <Carte titre="Fiche du livre">
        <ChampsFiche form={form} detailsOuverts />
      </Carte>
      <div className="flex flex-wrap justify-end gap-2.5">
        <BoutonLien to={`/bibliotheque/${entree.id}`} variante="secondaire">
          Annuler
        </BoutonLien>
        <Bouton type="submit" enCours={modification.isPending}>
          Enregistrer la fiche
        </Bouton>
      </div>
    </form>
  )
}

function GestionCouverture({ entree }: { entree: EntreeBibliotheque }) {
  const { envoyer, retirer } = useCouverture(entree.id, entree.livre.id)
  const champ = useRef<HTMLInputElement>(null)
  const idChamp = useId()
  const [erreur, setErreur] = useState<string | null>(null)

  const choisir = (fichier: File | undefined) => {
    setErreur(null)
    if (!fichier) return
    if (!TYPES_IMAGE.includes(fichier.type)) {
      setErreur('Choisissez une image JPEG, PNG ou WebP.')
    } else if (fichier.size > TAILLE_MAX) {
      setErreur('L’image dépasse 2 Mo.')
    } else {
      envoyer.mutate(fichier, {
        onError: (e) => setErreur(e.message),
      })
    }
    if (champ.current) champ.current.value = ''
  }

  return (
    <Carte titre="Couverture">
      <div className="flex flex-wrap items-center gap-6">
        <Couverture livre={entree.livre} largeur={104} />
        <div className="flex flex-col gap-3">
          <p className="max-w-sm text-[13px] text-encre-douce">
            JPEG, PNG ou WebP, 2 Mo au maximum. L’image est recadrée et ré-encodée : ses métadonnées
            (lieu, appareil) sont supprimées.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <input
              ref={champ}
              id={idChamp}
              type="file"
              accept={TYPES_IMAGE.join(',')}
              className="sr-only"
              onChange={(evenement) => choisir(evenement.target.files?.[0])}
            />
            <Bouton
              variante="secondaire"
              enCours={envoyer.isPending}
              icone={<ImageUp aria-hidden="true" className="size-4.5" />}
              onClick={() => champ.current?.click()}
            >
              {entree.livre.couverture_url ? 'Remplacer l’image' : 'Choisir une image'}
            </Bouton>
            {entree.livre.couverture_url && (
              <Bouton
                variante="fantome"
                enCours={retirer.isPending}
                icone={<Trash2 aria-hidden="true" className="size-4.5" />}
                onClick={() => retirer.mutate(undefined, { onError: (e) => setErreur(e.message) })}
              >
                Retirer l’image
              </Bouton>
            )}
          </div>
          {erreur && (
            <p role="alert" className="text-[13px] text-danger">
              {erreur}
            </p>
          )}
        </div>
      </div>
    </Carte>
  )
}
