import { clsx } from 'clsx'
import { Check, ChevronDown, LayoutGrid, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useMatch } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useMesCommunautes } from '@/features/communautes/api'
import { pluriel } from '@/lib/format'
import { useApparition } from '@/lib/useApparition'

/**
 * « Espace actif » de la maquette : l'espace personnel ou l'une des
 * communautés de l'utilisateur. L'espace découle de l'URL, ce qui garde
 * la navigation partageable et le contexte toujours explicite.
 */
export function SelecteurEspace() {
  const utilisateur = useUtilisateurConnecte()
  const correspondance = useMatch('/communautes/:slug/*')
  const slugActif = correspondance?.params.slug
  const { data: communautes = [] } = useMesCommunautes()
  const [ouvert, setOuvert] = useState(false)
  // Position fixe, calculée à l'ouverture : la barre latérale défile et rognerait le panneau.
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(
    null,
  )
  const { monte, sortant } = useApparition(ouvert)
  const idListe = useId()
  const conteneur = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)

  const fermer = () => setOuvert(false)
  const communauteActive = communautes.find((c) => c.slug === slugActif)

  useEffect(() => {
    if (!ouvert) return

    const fermerSiExterieur = (evenement: PointerEvent) => {
      if (!conteneur.current?.contains(evenement.target as Node)) setOuvert(false)
    }
    const fermerSurEchap = (evenement: KeyboardEvent) => {
      if (evenement.key !== 'Escape') return
      setOuvert(false)
      bouton.current?.focus()
    }
    const fermerSansFocus = () => setOuvert(false)
    document.addEventListener('pointerdown', fermerSiExterieur)
    document.addEventListener('keydown', fermerSurEchap)
    window.addEventListener('resize', fermerSansFocus)

    return () => {
      document.removeEventListener('pointerdown', fermerSiExterieur)
      document.removeEventListener('keydown', fermerSurEchap)
      window.removeEventListener('resize', fermerSansFocus)
    }
  }, [ouvert])

  return (
    <div ref={conteneur} className="relative">
      <button
        ref={bouton}
        type="button"
        aria-expanded={ouvert}
        aria-controls={idListe}
        onClick={() => {
          const cadre = bouton.current?.getBoundingClientRect()
          if (!ouvert && cadre) {
            const width = Math.min(300, window.innerWidth - 32)
            setPosition({
              top: cadre.bottom + 8,
              left: Math.max(16, Math.min(cadre.left, window.innerWidth - width - 16)),
              width,
            })
          }
          setOuvert((valeur) => !valeur)
        }}
        className="group flex w-full flex-col text-left text-encre"
      >
        <span className="etiquette text-encre-douce">Espace</span>
        <span className="mt-1.5 flex w-full items-center gap-2.5 border-b border-encre py-2 font-semibold transition-colors group-hover:border-accent">
          {communauteActive ? (
            <Avatar
              nom={communauteActive.nom}
              photo={communauteActive.image_url}
              forme="carre"
              taille="mini"
            />
          ) : (
            <Avatar nom={utilisateur.nom} photo={utilisateur.photo_url} taille="mini" />
          )}
          <span className="min-w-0 flex-1 truncate">{communauteActive?.nom ?? 'Personnel'}</span>
          <ChevronDown
            aria-hidden="true"
            className={clsx(
              'size-4 shrink-0 transition-transform duration-200',
              ouvert && 'rotate-180',
            )}
          />
        </span>
        <span className="sr-only">— changer d’espace</span>
      </button>

      {monte && (
        <div
          id={idListe}
          data-sortant={sortant || undefined}
          aria-hidden={sortant || undefined}
          inert={sortant}
          style={position ?? undefined}
          className="panneau-flottant fixed z-40 p-1.5"
        >
          <p className="px-2.5 pt-2 pb-1.5 etiquette text-encre-douce">Changer d’espace</p>
          <ListeEspaces onChoisir={fermer} />
        </div>
      )}
    </div>
  )
}

/**
 * Les espaces de l'utilisateur (personnel, puis ses communautés) et les
 * raccourcis de création : partagé par le sélecteur et le menu mobile.
 */
export function ListeEspaces({ onChoisir }: { onChoisir: () => void }) {
  const utilisateur = useUtilisateurConnecte()
  const slugActif = useMatch('/communautes/:slug/*')?.params.slug
  const { data: communautes = [] } = useMesCommunautes()
  const fermer = onChoisir

  return (
    <>
      <ul className="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
        <li>
          <Entree
            to="/tableau-de-bord"
            actif={!slugActif}
            onClick={fermer}
            visuel={<Avatar nom={utilisateur.nom} photo={utilisateur.photo_url} taille="petite" />}
            titre="Personnel"
            detail="Vos lectures, carnets et notes"
          />
        </li>
        {communautes.map((communaute) => (
          <li key={communaute.id}>
            <Entree
              to={`/communautes/${communaute.slug}`}
              actif={communaute.slug === slugActif}
              onClick={fermer}
              visuel={
                <Avatar
                  nom={communaute.nom}
                  photo={communaute.image_url}
                  forme="carre"
                  taille="petite"
                />
              }
              titre={communaute.nom}
              detail={`${communaute.mon_role.libelle} · ${pluriel(communaute.nombre_membres, 'membre')}`}
            />
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex flex-col gap-0.5 border-t border-ligne pt-1.5">
        <Link to="/nouvelle-communaute" onClick={fermer} className={CLASSE_ACTION}>
          <span className="flex size-8.5 items-center justify-center rounded-controle bg-accent/10 text-accent">
            <Plus aria-hidden="true" className="size-4" />
          </span>
          Créer une communauté
        </Link>
        <Link to="/communautes" onClick={fermer} className={CLASSE_ACTION}>
          <span className="flex size-8.5 items-center justify-center rounded-controle bg-fond-doux text-encre-douce">
            <LayoutGrid aria-hidden="true" className="size-4" />
          </span>
          Toutes mes communautés
        </Link>
      </div>
    </>
  )
}

const CLASSE_ACTION =
  'flex min-h-11 items-center gap-3 rounded-lg px-2 text-[15px] font-medium text-encre no-underline transition-colors hover:bg-fond-doux hover:text-encre'

function Entree({
  to,
  actif,
  onClick,
  visuel,
  titre,
  detail,
}: {
  to: string
  actif: boolean
  onClick: () => void
  visuel: ReactNode
  titre: string
  detail: string
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={actif ? 'true' : undefined}
      className={clsx(
        'flex min-h-12 items-center gap-3 rounded-lg px-2 py-1.5 text-encre no-underline transition-colors hover:bg-fond-doux hover:text-encre',
        actif && 'bg-fond-doux',
      )}
    >
      {visuel}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold">{titre}</span>
        <span className="truncate text-[12px] text-encre-douce">{detail}</span>
      </span>
      {actif && <Check aria-hidden="true" className="size-4 shrink-0 text-accent" />}
    </Link>
  )
}
