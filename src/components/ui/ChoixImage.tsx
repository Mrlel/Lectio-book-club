import { ImageUp } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Avatar } from './Avatar'
import { Bouton } from './Bouton'

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp']
export const TAILLE_MAX_IMAGE_MO = 5

/**
 * Choix d'une image carrée facultative (photo de profil, image d'une
 * communauté) : aperçu, ajout ou remplacement, retrait. Le serveur recadre
 * l'image et la ré-encode ; ici, on écarte d'avance les fichiers refusés.
 */
export function ChoixImage({
  nom,
  image,
  forme = 'rond',
  mot = 'image',
  aide,
  libelleChamp,
  envoi,
  retrait,
  erreurServeur,
  onEnvoyer,
  onRetirer,
}: {
  /** Nom représenté (initiales à défaut d'image). */
  nom: string
  image: string | null | undefined
  forme?: 'rond' | 'carre'
  /** « Ajouter une photo » ou « Ajouter une image ». */
  mot?: 'photo' | 'image'
  aide: ReactNode
  /** Nom accessible du sélecteur de fichier. */
  libelleChamp: string
  envoi: boolean
  retrait: boolean
  erreurServeur: string | null
  onEnvoyer: (fichier: File) => void
  onRetirer: () => void
}) {
  const champ = useRef<HTMLInputElement>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const message = erreur ?? erreurServeur

  const choisir = (fichier: File | undefined) => {
    if (champ.current) champ.current.value = ''
    setErreur(null)
    if (!fichier) return
    if (!TYPES_IMAGE.includes(fichier.type))
      return setErreur('Choisissez une image JPEG, PNG ou WebP.')
    if (fichier.size > TAILLE_MAX_IMAGE_MO * 1024 * 1024) {
      return setErreur(`L’image dépasse ${TAILLE_MAX_IMAGE_MO} Mo.`)
    }
    onEnvoyer(fichier)
  }

  return (
    <div className="flex flex-wrap items-center gap-6">
      <Avatar nom={nom} photo={image} forme={forme} taille="tres-grande" />
      <div className="flex min-w-0 flex-[1_1_14rem] flex-col items-start gap-3">
        <p className="text-[15px] text-encre-douce">{aide}</p>
        <div className="flex flex-wrap gap-2.5">
          <input
            ref={champ}
            type="file"
            accept={TYPES_IMAGE.join(',')}
            aria-label={libelleChamp}
            className="sr-only"
            onChange={(evenement) => choisir(evenement.target.files?.[0])}
          />
          <Bouton
            variante="secondaire"
            icone={<ImageUp aria-hidden="true" className="size-4.5" />}
            enCours={envoi}
            disabled={retrait}
            onClick={() => champ.current?.click()}
          >
            {mot === 'photo'
              ? image
                ? 'Changer la photo'
                : 'Ajouter une photo'
              : image
                ? 'Changer l’image'
                : 'Ajouter une image'}
          </Bouton>
          {image && (
            <Bouton
              variante="fantome"
              enCours={retrait}
              disabled={envoi}
              onClick={() => {
                setErreur(null)
                onRetirer()
              }}
            >
              Retirer
            </Bouton>
          )}
        </div>
        {message && (
          <p role="alert" className="text-[13px] text-danger">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}
