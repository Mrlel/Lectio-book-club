import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  NotebookPen,
  PenLine,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Alerte } from '@/components/ui/Alerte'
import { Bouton, BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SquelettePage } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useSeancesCarnet } from '@/features/seances/api'
import { ListeSeances } from '@/features/seances/components/ListeSeances'
import { dateLongue, dureeLisible, pluriel } from '@/lib/format'
import { ErreurApi } from '@/lib/http'
import type { Carnet } from '@/types/api'
import { useArchiverCarnet, useCarnet, useModifierCarnet, useSupprimerCarnet } from '../api'
import { FormulaireCarnet } from '../components/FormulaireCarnet'
import { COULEUR_PAR_DEFAUT } from '../couleurs'

/** Un carnet de lecture : en-tête, actions de son auteur, puis ses séances. */
export function CarnetPage() {
  const { id = '' } = useParams()
  const { data: carnet, isPending, isError, error, refetch } = useCarnet(id)

  if (isPending) return <SquelettePage libelle="Chargement du carnet…" />

  if (isError) {
    if (error instanceof ErreurApi && error.estIntrouvable) {
      return (
        <EtatVide
          icone={NotebookPen}
          titre="Carnet introuvable"
          actions={<BoutonLien to="/carnets">Mes carnets</BoutonLien>}
        >
          Il n’existe pas, a été supprimé, ou n’est pas partagé avec vous.
        </EtatVide>
      )
    }

    return <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={
          carnet.est_auteur ? '/carnets' : `/communautes/${carnet.communaute?.slug ?? ''}/carnets`
        }
        className="inline-flex items-center gap-1.5 self-start text-sm"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />{' '}
        {carnet.est_auteur ? 'Mes carnets' : (carnet.communaute?.nom ?? 'Retour')}
      </Link>

      <header className="flex gap-5">
        <span
          aria-hidden="true"
          className="w-2 shrink-0 rounded-xs"
          style={{ background: carnet.couleur ?? COULEUR_PAR_DEFAUT }}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="titre-display text-3xl leading-[1.15] sm:text-[38px]">{carnet.titre}</h1>
          {carnet.description && (
            <p className="max-w-2xl whitespace-pre-line text-encre-douce">{carnet.description}</p>
          )}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-encre-douce">
            {carnet.communaute ? (
              <span className="inline-flex items-center gap-1.5">
                <Users aria-hidden="true" className="size-4" />
                Partagé avec{' '}
                <Link to={`/communautes/${carnet.communaute.slug}`}>{carnet.communaute.nom}</Link>
              </span>
            ) : (
              <span>Carnet privé</span>
            )}
            {carnet.auteur && <span>· tenu par {carnet.auteur.nom}</span>}
            <span>· créé le {dateLongue(carnet.cree_le)}</span>
          </p>
        </div>
      </header>

      {carnet.archive_le && (
        <Alerte titre="Carnet archivé">
          Archivé le {dateLongue(carnet.archive_le)}. Désarchivez-le pour le retrouver dans vos
          carnets en cours.
        </Alerte>
      )}

      {carnet.est_auteur && <ActionsAuteur carnet={carnet} />}

      <SeancesDuCarnet carnet={carnet} />
    </div>
  )
}

function ActionsAuteur({ carnet }: { carnet: Carnet }) {
  const navigate = useNavigate()
  const utilisateur = useUtilisateurConnecte()
  const modification = useModifierCarnet(carnet.id)
  const archivage = useArchiverCarnet(carnet.id)
  const suppression = useSupprimerCarnet(carnet.id)
  const [modale, setModale] = useState<'modifier' | 'supprimer' | null>(null)
  const desactive = !utilisateur.email_verifie

  return (
    <div className="flex flex-wrap gap-2.5 max-sm:flex-col max-sm:[&>*]:w-full">
      <Bouton
        variante="secondaire"
        disabled={desactive}
        icone={<PenLine aria-hidden="true" className="size-4.5" />}
        onClick={() => setModale('modifier')}
      >
        Modifier
      </Bouton>
      <Bouton
        variante="fantome"
        disabled={desactive}
        enCours={archivage.isPending}
        icone={
          carnet.archive_le ? (
            <ArchiveRestore aria-hidden="true" className="size-4.5" />
          ) : (
            <Archive aria-hidden="true" className="size-4.5" />
          )
        }
        onClick={() => archivage.mutate(!carnet.archive_le)}
      >
        {carnet.archive_le ? 'Désarchiver' : 'Archiver'}
      </Bouton>
      <Bouton
        variante="fantome"
        disabled={desactive}
        icone={<Trash2 aria-hidden="true" className="size-4.5" />}
        onClick={() => setModale('supprimer')}
      >
        Supprimer
      </Bouton>
      {archivage.isError && <Alerte ton="erreur">{archivage.error.message}</Alerte>}

      <Modale
        ouverte={modale === 'modifier'}
        onFermer={() => setModale(null)}
        titre="Modifier le carnet"
      >
        <FormulaireCarnet
          carnet={carnet}
          enCours={modification.isPending}
          libelleEnvoi="Enregistrer"
          onAnnuler={() => setModale(null)}
          onEnvoyer={async (donnees) => {
            await modification.mutateAsync(donnees)
            setModale(null)
          }}
        />
      </Modale>

      <Modale
        ouverte={modale === 'supprimer'}
        onFermer={() => setModale(null)}
        titre="Supprimer ce carnet ?"
        description={`« ${carnet.titre} » et les séances qu’il contient ne seront plus accessibles.`}
        actions={
          <>
            <Bouton variante="secondaire" onClick={() => setModale(null)}>
              Annuler
            </Bouton>
            <Bouton
              variante="danger"
              enCours={suppression.isPending}
              onClick={() =>
                suppression.mutate(undefined, { onSuccess: () => navigate('/carnets') })
              }
            >
              Supprimer
            </Bouton>
          </>
        }
      >
        {suppression.isError && <Alerte ton="erreur">{suppression.error.message}</Alerte>}
      </Modale>
    </div>
  )
}

function SeancesDuCarnet({ carnet }: { carnet: Carnet }) {
  const utilisateur = useUtilisateurConnecte()
  const seances = useSeancesCarnet(carnet.id)
  const stats = carnet.statistiques
  const peutEcrire = carnet.est_auteur && !carnet.archive_le && utilisateur.email_verifie

  return (
    <Carte
      titre="Séances"
      aparte={
        stats && stats.seances > 0
          ? `${pluriel(stats.seances, 'séance')} · ${pluriel(stats.pages, 'page')} · ${dureeLisible(stats.minutes)}`
          : undefined
      }
    >
      {peutEcrire && (
        <BoutonLien
          to={`/seances/nouvelle?carnet=${carnet.id}`}
          className="mb-5"
          icone={<Plus aria-hidden="true" className="size-4.5" />}
        >
          Nouvelle séance
        </BoutonLien>
      )}
      <ListeSeances
        requete={seances}
        contexte="carnet"
        modifiable={peutEcrire}
        vide={
          <p className="text-encre-douce">
            {carnet.est_auteur
              ? 'Aucune séance pour l’instant : consignez la première après votre prochaine lecture.'
              : 'Aucune séance consignée dans ce carnet pour l’instant.'}
          </p>
        }
      />
    </Carte>
  )
}
