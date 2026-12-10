import { useState } from 'react'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton } from '@/components/ui/Bouton'
import { CaseACocher, ChampTexte, ListeDeroulante, ZoneTexte } from '@/components/ui/Champ'
import { Modale } from '@/components/ui/Modale'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useCreerCarnet, useMesCarnets } from '@/features/carnets/api'
import { useCreerSeance, useSeancesLivre } from '@/features/seances/api'
import { dateIso, dureeLisible } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import type { EntreeBibliotheque } from '@/types/api'
import type { BilanLecture } from '../suiviLecture'

interface ModaleSeanceProps {
  entree: EntreeBibliotheque
  /** null : fenêtre fermée. */
  bilan: BilanLecture | null
  /** Lecture interrompue (onglet fermé) retrouvée à la réouverture du livre. */
  reprise?: boolean
  /** Fermer sans décider (Échap) : on reste dans le lecteur. */
  onFermer: () => void
  /** Séance enregistrée (true) ou écartée (false). */
  onTerminee: (enregistree: boolean) => void
}

const heure = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

/** Propose d'enregistrer la séance mesurée par le lecteur, préremplie et modifiable. */
export function ModaleSeance({
  entree,
  bilan,
  reprise = false,
  onFermer,
  onTerminee,
}: ModaleSeanceProps) {
  return (
    <Modale
      ouverte={bilan !== null}
      onFermer={onFermer}
      titre={reprise ? 'Lecture non enregistrée' : 'Enregistrer cette séance ?'}
      description={
        bilan &&
        (reprise
          ? `Vous avez lu « ${entree.livre.titre} » le ${new Date(bilan.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} sans enregistrer la séance.`
          : `Vous avez lu ${dureeLisible(Math.max(1, bilan.minutes))}. Vérifiez la séance avant de l’ajouter à votre carnet.`)
      }
    >
      {/* Remonté à chaque ouverture : le formulaire repart du nouveau bilan. */}
      {bilan && (
        <Formulaire key={bilan.debut} entree={entree} bilan={bilan} onTerminee={onTerminee} />
      )}
    </Modale>
  )
}

function Formulaire({
  entree,
  bilan,
  onTerminee,
}: {
  entree: EntreeBibliotheque
  bilan: BilanLecture
  onTerminee: (enregistree: boolean) => void
}) {
  const utilisateur = useUtilisateurConnecte()
  const carnets = useMesCarnets()
  const seancesDuLivre = useSeancesLivre(entree.id)
  const creationCarnet = useCreerCarnet()
  const creationSeance = useCreerSeance()

  const pagesLivre = entree.livre.nombre_pages
  // Les pages du PDF peuvent dépasser la pagination du livre (pages de garde, annexes).
  const borner = (page: number) => (pagesLivre ? Math.min(page, pagesLivre) : page)
  const debut = new Date(bilan.debut)

  const [carnetChoisi, setCarnetChoisi] = useState<string | null>(null)
  const [nouveauCarnet, setNouveauCarnet] = useState('Mon carnet de lecture')
  const [duree, setDuree] = useState(String(Math.max(1, bilan.minutes)))
  const [pageDebut, setPageDebut] = useState(String(borner(bilan.pageDebut)))
  const [pageFin, setPageFin] = useState(String(borner(bilan.pageFin)))
  const [resume, setResume] = useState('')
  const [termine, setTermine] = useState(
    bilan.totalPages !== null && bilan.pageFin >= bilan.totalPages,
  )

  const disponibles = (carnets.data ?? []).filter(
    (carnet) => carnet.est_auteur && !carnet.archive_le,
  )
  // Par défaut, le carnet de la dernière séance de ce livre, sinon le plus récent.
  const dernierCarnet = seancesDuLivre.data?.pages[0]?.data[0]?.carnet?.id
  const carnetId =
    carnetChoisi ??
    disponibles.find((carnet) => carnet.id === dernierCarnet)?.id ??
    disponibles[0]?.id ??
    null

  const enCours = creationCarnet.isPending || creationSeance.isPending
  const erreur = creationCarnet.error ?? creationSeance.error
  const erreursChamps = erreur instanceof ErreurApi ? erreur.erreurs : {}
  const champ = (nom: string) => erreursChamps[nom]?.[0]

  const enregistrer = async () => {
    try {
      const idCarnet =
        carnetId ??
        (
          await creationCarnet.mutateAsync({
            titre: nouveauCarnet.trim() || 'Mon carnet de lecture',
            description: null,
            couleur: null,
            communaute_id: null,
          })
        ).id
      await creationSeance.mutateAsync({
        carnetId: idCarnet,
        donnees: {
          livre_bibliotheque_id: entree.id,
          date_lecture: dateIso(debut),
          heure_debut: heure(debut),
          heure_fin: null,
          page_debut: pageDebut === '' ? null : Number(pageDebut),
          page_fin: pageFin === '' ? null : Number(pageFin),
          pages_lues: pageDebut === '' || pageFin === '' ? 0 : null,
          duree_minutes: Number(duree) || 1,
          resume: resume.trim() || null,
          ressenti: null,
          notes_complementaires: null,
          livre_termine: termine,
        },
      })
      onTerminee(true)
    } catch {
      // Erreur affichée sous le formulaire.
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {carnets.isPending ? (
        <p className="text-encre-douce">Chargement de vos carnets…</p>
      ) : disponibles.length > 0 ? (
        <ListeDeroulante
          libelle="Carnet"
          value={carnetId ?? ''}
          onChange={(evenement) => setCarnetChoisi(evenement.target.value)}
        >
          {disponibles.map((carnet) => (
            <option key={carnet.id} value={carnet.id}>
              {carnet.titre}
            </option>
          ))}
        </ListeDeroulante>
      ) : (
        <ChampTexte
          libelle="Nouveau carnet"
          aide="Vous n’avez pas encore de carnet : celui-ci sera créé pour cette séance."
          maxLength={150}
          value={nouveauCarnet}
          erreur={champ('titre')}
          onChange={(evenement) => setNouveauCarnet(evenement.target.value)}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <ChampTexte
          libelle="Durée (min)"
          type="number"
          min={1}
          max={1440}
          inputMode="numeric"
          value={duree}
          erreur={champ('duree_minutes')}
          onChange={(evenement) => setDuree(evenement.target.value)}
        />
        <ChampTexte
          libelle="De la page"
          type="number"
          min={0}
          inputMode="numeric"
          value={pageDebut}
          erreur={champ('page_debut')}
          onChange={(evenement) => setPageDebut(evenement.target.value)}
        />
        <ChampTexte
          libelle="À la page"
          type="number"
          min={0}
          inputMode="numeric"
          value={pageFin}
          erreur={champ('page_fin') ?? champ('pages_lues')}
          onChange={(evenement) => setPageFin(evenement.target.value)}
        />
      </div>
      <p className="-mt-2 text-[13px] text-encre-douce">
        Pages du fichier PDF : corrigez-les si la numérotation du livre imprimé diffère.
      </p>

      <ZoneTexte
        libelle="Ce que vous avez lu"
        facultatif
        rows={3}
        maxLength={5000}
        value={resume}
        onChange={(evenement) => setResume(evenement.target.value)}
      />

      <CaseACocher
        libelle="J’ai terminé ce livre"
        checked={termine}
        onChange={(evenement) => setTermine(evenement.target.checked)}
      />

      {!utilisateur.email_verifie && (
        <Alerte ton="erreur" titre="Adresse e-mail à confirmer">
          Confirmez votre adresse e-mail pour enregistrer des séances.
        </Alerte>
      )}
      {erreur && Object.keys(erreursChamps).length === 0 && (
        <Alerte ton="erreur">{erreur.message}</Alerte>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Bouton variante="secondaire" disabled={enCours} onClick={() => onTerminee(false)}>
          Ne pas enregistrer
        </Bouton>
        <Bouton
          enCours={enCours}
          disabled={!utilisateur.email_verifie}
          onClick={() => void enregistrer()}
        >
          Enregistrer la séance
        </Bouton>
      </div>
    </div>
  )
}
