import { BookOpen, Download, FileUp, Trash2 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { Modale } from '@/components/ui/Modale'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { dateLongue } from '@/lib/format'
import type { EntreeBibliotheque } from '@/types/api'
import {
  TAILLE_MAX_PDF_MO,
  urlFichier,
  useDeposerPdf,
  useRetirerFichier,
  verifierPdf,
} from '../api'

const tailleLisible = (octets: number | null) =>
  octets === null
    ? ''
    : octets >= 1024 * 1024
      ? `${(octets / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
      : `${Math.max(1, Math.round(octets / 1024))} Ko`

/** Le PDF du livre : dépôt, remplacement, lecture, téléchargement, retrait. */
export function GestionFichier({ entree }: { entree: EntreeBibliotheque }) {
  const utilisateur = useUtilisateurConnecte()
  const depot = useDeposerPdf(entree)
  const retrait = useRetirerFichier(entree.id)
  const champ = useRef<HTMLInputElement>(null)
  const idChamp = useId()
  const [progression, setProgression] = useState<number | null>(null)
  const [parametres] = useSearchParams()
  // Retour de l'ajout d'un livre dont le PDF n'a pas pu être envoyé.
  const [erreur, setErreur] = useState<string | null>(() =>
    parametres.get('fichier') === 'echec'
      ? 'Le livre a été ajouté, mais son PDF n’a pas pu être envoyé : réessayez ici.'
      : null,
  )
  const [confirmation, setConfirmation] = useState(false)
  const { fichier } = entree

  const choisir = (choisi: File | undefined) => {
    setErreur(null)
    if (champ.current) champ.current.value = ''
    if (!choisi) return
    const probleme = verifierPdf(choisi)
    if (probleme) return setErreur(probleme)
    setProgression(0)
    depot.mutate(
      { fichier: choisi, onProgression: setProgression },
      { onError: (e) => setErreur(e.message), onSettled: () => setProgression(null) },
    )
  }

  return (
    <Carte titre="Fichier du livre">
      <div className="flex flex-col gap-4">
        {fichier ? (
          <div className="flex flex-col gap-1">
            <p className="font-medium break-all">{fichier.nom}</p>
            <p className="etiquette text-encre-douce">
              {tailleLisible(fichier.taille)}
              {fichier.ajoute_le && ` · ajouté le ${dateLongue(fichier.ajoute_le)}`}
              {fichier.page && fichier.page > 1 && ` · repris à la page ${fichier.page}`}
            </p>
          </div>
        ) : (
          <p className="text-[15px] text-encre-douce">
            Déposez le PDF du livre pour le lire ici, page après page. Il reste privé : vous seul
            pouvez l’ouvrir. PDF, {TAILLE_MAX_PDF_MO} Mo au maximum.
          </p>
        )}

        {progression !== null && (
          <div className="flex flex-col gap-1.5">
            <progress
              value={progression}
              max={100}
              aria-label="Envoi du fichier"
              className="h-1 w-full"
            />
            <p className="etiquette text-encre-douce" aria-live="polite">
              {progression < 100 ? `Envoi… ${progression} %` : 'Préparation du livre…'}
            </p>
          </div>
        )}
        {erreur && (
          <p role="alert" className="text-[13px] text-danger">
            {erreur}
          </p>
        )}

        <div className="flex flex-wrap gap-2.5">
          {fichier && (
            <BoutonLien
              to={`/bibliotheque/${entree.id}/lire`}
              icone={<BookOpen aria-hidden="true" className="size-4.5" />}
            >
              Lire
            </BoutonLien>
          )}
          <input
            ref={champ}
            id={idChamp}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-label={fichier ? 'Remplacer le PDF' : 'Choisir un PDF'}
            onChange={(evenement) => choisir(evenement.target.files?.[0])}
          />
          <Bouton
            variante="secondaire"
            enCours={depot.isPending}
            disabled={!utilisateur.email_verifie}
            icone={<FileUp aria-hidden="true" className="size-4.5" />}
            onClick={() => champ.current?.click()}
          >
            {fichier ? 'Remplacer le PDF' : 'Ajouter le PDF'}
          </Bouton>
          {fichier && (
            <>
              <a
                href={urlFichier(entree.id, true)}
                className="inline-flex min-h-11 items-center gap-2 px-3 text-[15px] hover:text-accent"
              >
                <Download aria-hidden="true" className="size-4.5" /> Télécharger
              </a>
              <Bouton
                variante="fantome"
                disabled={!utilisateur.email_verifie}
                icone={<Trash2 aria-hidden="true" className="size-4.5" />}
                onClick={() => setConfirmation(true)}
              >
                Retirer le PDF
              </Bouton>
            </>
          )}
        </div>
      </div>

      <Modale
        ouverte={confirmation}
        onFermer={() => setConfirmation(false)}
        titre="Retirer le PDF ?"
        description="Le fichier sera supprimé de Lectorum. Le livre, vos notes et vos séances sont conservés."
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setConfirmation(false)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={retrait.isPending}
              onClick={() => retrait.mutate(undefined, { onSuccess: () => setConfirmation(false) })}
            >
              Retirer
            </Bouton>
          </>
        }
      >
        {retrait.isError && <Alerte ton="erreur">{retrait.error.message}</Alerte>}
      </Modale>
    </Carte>
  )
}
