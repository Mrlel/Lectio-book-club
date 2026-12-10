import {
  ArrowLeft,
  BookX,
  Download,
  ExternalLink,
  Maximize,
  Minimize,
  NotebookPen,
} from 'lucide-react'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { SqueletteLivreOuvert } from '@/components/ui/Squelette'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { useEntree } from '@/features/bibliotheque/api'
import { ErreurApi } from '@/lib/http'
import type { EntreeBibliotheque } from '@/types/api'
import { memoriserPage, urlFichier } from '../api'
import { LecteurPdf } from '../components/LecteurPdf'
import { ModaleSeance } from '../components/ModaleSeance'
import type { BilanLecture } from '../suiviLecture'
import { lireBrouillon, oublierBrouillon, SEUIL_MINUTES, useSuiviLecture } from '../suiviLecture'

/** Lecture immersive du PDF d'un livre (« /bibliotheque/:id/lire »). */
export function LecteurPage() {
  const { id = '' } = useParams()
  const entree = useEntree(id)

  if (entree.isPending) return <SqueletteLivreOuvert />
  if (entree.isError) {
    if (entree.error instanceof ErreurApi && entree.error.estIntrouvable) {
      return (
        <div className="p-8">
          <EtatVide
            icone={BookX}
            titre="Livre introuvable"
            actions={<BoutonLien to="/bibliotheque">Bibliothèque</BoutonLien>}
          >
            Il ne figure pas (ou plus) dans votre bibliothèque.
          </EtatVide>
        </div>
      )
    }
    return (
      <ErreurChargement message={entree.error.message} onReessayer={() => void entree.refetch()} />
    )
  }

  return <Lecture key={entree.data.fichier?.ajoute_le ?? 'aucun'} entree={entree.data} />
}

function Lecture({ entree }: { entree: EntreeBibliotheque }) {
  const zone = useRef<HTMLDivElement>(null)
  // Page de reprise lue une fois : les rafraîchissements de la fiche ne rouvrent pas le livre.
  const [pageInitiale] = useState(() => entree.fichier?.page ?? 1)
  const [pleinEcran, setPleinEcran] = useState(false)
  const minuterie = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const suivi = useSuiviLecture(entree.id, pageInitiale)
  // Séance proposée : lecture interrompue retrouvée, fin demandée, ou départ du lecteur.
  const [proposition, setProposition] = useState<{ bilan: BilanLecture; reprise: boolean } | null>(
    () => {
      const brouillon = lireBrouillon(entree.id)
      return brouillon ? { bilan: brouillon, reprise: true } : null
    },
  )
  // Quitter le livre après une vraie lecture : on propose d'abord la séance.
  const blocage = useBlocker(({ currentLocation, nextLocation }) => {
    if (currentLocation.pathname === nextLocation.pathname || proposition !== null) return false
    const bilan = suivi.bilan()
    if (bilan.minutes < SEUIL_MINUTES) return false
    setProposition({ bilan, reprise: false })

    return true
  })

  useEffect(() => {
    const changer = () => setPleinEcran(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', changer)
    return () => {
      document.removeEventListener('fullscreenchange', changer)
      clearTimeout(minuterie.current)
    }
  }, [])

  useEffect(() => {
    document.title = `${entree.livre.titre} · Lectorum`
  }, [entree.livre.titre])

  if (!entree.fichier) {
    return (
      <div className="p-8">
        <EtatVide
          icone={BookX}
          titre="Aucun fichier pour ce livre"
          actions={
            <BoutonLien to={`/bibliotheque/${entree.id}?onglet=suivi`}>
              Ajouter le fichier PDF
            </BoutonLien>
          }
        >
          Déposez le PDF du livre depuis sa fiche pour le lire ici.
        </EtatVide>
      </div>
    )
  }

  const fermerProposition = () => {
    if (proposition?.reprise) oublierBrouillon(entree.id)
    setProposition(null)
    if (blocage.state === 'blocked') blocage.reset()
  }

  const conclure = () => {
    if (proposition?.reprise) oublierBrouillon(entree.id)
    else suivi.reinitialiser()
    setProposition(null)
    if (blocage.state === 'blocked') blocage.proceed()
  }

  // Position mémorisée une seconde après la dernière page tournée.
  const memoriser = (page: number) => {
    clearTimeout(minuterie.current)
    minuterie.current = setTimeout(
      () => void memoriserPage(entree.id, page).catch(() => undefined),
      1000,
    )
  }

  const basculerPleinEcran = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void zone.current?.requestFullscreen?.()
  }

  return (
    <div ref={zone} className="flex h-dvh flex-col bg-fond-doux px-3 pt-3 pb-4 sm:px-6 sm:pt-4">
      <header className="flex items-center gap-3">
        <Link
          to={`/bibliotheque/${entree.id}`}
          aria-label="Revenir à la fiche du livre"
          className="flex size-11 shrink-0 items-center justify-center text-encre hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </Link>
        <div className="hidden shrink-0 sm:block">
          <Couverture livre={entree.livre} largeur={30} className="align-middle" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold sm:text-lg">{entree.livre.titre}</h1>
          <p className="truncate etiquette text-encre-douce">{entree.fichier.nom}</p>
        </div>
        <button
          type="button"
          onClick={() => setProposition({ bilan: suivi.bilan(), reprise: false })}
          className="flex min-h-11 items-center gap-2 px-2 font-medium text-encre hover:text-accent sm:px-3"
        >
          <NotebookPen aria-hidden="true" className="size-5" strokeWidth={1.6} />
          <span className="sr-only md:not-sr-only">Terminer la séance</span>
        </button>
        <a
          href={urlFichier(entree.id)}
          target="_blank"
          rel="noopener"
          title="Ouvrir dans le lecteur du navigateur (recherche et sélection du texte)"
          className="hidden size-11 items-center justify-center text-encre hover:text-accent sm:flex"
        >
          <ExternalLink aria-hidden="true" className="size-5" />
          <span className="sr-only">Ouvrir dans le lecteur du navigateur</span>
        </a>
        <a
          href={urlFichier(entree.id, true)}
          title="Télécharger le PDF"
          className="flex size-11 items-center justify-center text-encre hover:text-accent"
        >
          <Download aria-hidden="true" className="size-5" />
          <span className="sr-only">Télécharger le PDF</span>
        </a>
        {typeof document.documentElement.requestFullscreen === 'function' && (
          <button
            type="button"
            onClick={basculerPleinEcran}
            aria-pressed={pleinEcran}
            title={pleinEcran ? 'Quitter le plein écran' : 'Plein écran'}
            className="hidden size-11 items-center justify-center text-encre hover:text-accent sm:flex"
          >
            {pleinEcran ? (
              <Minimize aria-hidden="true" className="size-5" />
            ) : (
              <Maximize aria-hidden="true" className="size-5" />
            )}
            <span className="sr-only">{pleinEcran ? 'Quitter le plein écran' : 'Plein écran'}</span>
          </button>
        )}
      </header>
      <LecteurPdf
        url={urlFichier(entree.id)}
        pageInitiale={pageInitiale}
        onPageChange={(page, total, double) => {
          memoriser(page)
          suivi.signalerPage(page, total, double)
        }}
      />
      <ModaleSeance
        entree={entree}
        bilan={proposition?.bilan ?? null}
        reprise={proposition?.reprise}
        onFermer={fermerProposition}
        onTerminee={conclure}
      />
    </div>
  )
}
