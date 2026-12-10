import { clsx } from 'clsx'
import { Archive, NotebookPen, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Bouton } from '@/components/ui/Bouton'
import { SqueletteCartes } from '@/components/ui/Squelette'
import { Aide } from '@/components/ui/Aide'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { Modale } from '@/components/ui/Modale'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useCreerCarnet, useMesCarnets } from '../api'
import { CarteCarnet } from '../components/CarteCarnet'
import { FormulaireCarnet } from '../components/FormulaireCarnet'

/** Mes carnets de lecture, en cours ou archivés. */
export function CarnetsPage() {
  const [parametres] = useSearchParams()
  const archives = parametres.get('onglet') === 'archives'
  const { data, isPending, isError, error, refetch } = useMesCarnets(archives)
  const utilisateur = useUtilisateurConnecte()
  const navigate = useNavigate()
  const creation = useCreerCarnet()
  const [creer, setCreer] = useState(false)

  return (
    <>
      <EnTetePage
        titre="Mes carnets"
        sousTitre="Un carnet par projet de lecture : un club, une saison, un thème."
        aide={
          <Aide libelle="À quoi sert un carnet ?" titre="Carnet ou note ?">
            <p>
              Un <strong>carnet</strong> est le journal de vos <strong>séances de lecture</strong> :
              quand et combien vous lisez. Chaque séance indique la date, la durée, les pages lues,
              un résumé et votre ressenti.
            </p>
            <p>
              Un carnet peut réunir plusieurs livres ; nommez-le comme vous voulez (« Lectures de
              décembre », « Club du jeudi »), archivez-le, ou partagez-le dans une communauté.
            </p>
            <p>
              Les séances font avancer votre page dans le livre et alimentent vos chiffres : temps
              de lecture, série de jours, objectifs, statistiques.
            </p>
            <p className="text-encre-douce">
              Ce que vous retenez d’un livre (idées, passages, questions) va plutôt dans les{' '}
              <Link to="/notes">notes</Link>.
            </p>
          </Aide>
        }
        actions={
          <Bouton
            icone={<Plus aria-hidden="true" className="size-4.5" />}
            disabled={!utilisateur.email_verifie}
            onClick={() => setCreer(true)}
          >
            Nouveau carnet
          </Bouton>
        }
      />

      <nav aria-label="Listes de carnets" className="barre-onglets gap-1">
        {[
          { libelle: 'En cours', lien: '/carnets', actif: !archives },
          { libelle: 'Archivés', lien: '/carnets?onglet=archives', actif: archives },
        ].map(({ libelle, lien, actif }) => (
          <Link
            key={lien}
            to={lien}
            aria-current={actif ? 'page' : undefined}
            className={clsx(
              'flex min-h-11 items-center border-b-2 px-3 font-medium',
              actif
                ? 'border-accent text-accent'
                : 'border-transparent text-encre-douce hover:text-encre',
            )}
          >
            {libelle}
          </Link>
        ))}
      </nav>

      {isPending ? (
        <SqueletteCartes libelle="Chargement des carnets…" />
      ) : isError ? (
        <ErreurChargement message={error.message} onReessayer={() => void refetch()} />
      ) : data.length === 0 ? (
        archives ? (
          <EtatVide icone={Archive} titre="Aucun carnet archivé">
            Archivez un carnet terminé pour alléger votre liste ; il reste consultable ici.
          </EtatVide>
        ) : (
          <EtatVide
            icone={NotebookPen}
            titre="Commencez votre premier carnet"
            actions={
              <Bouton disabled={!utilisateur.email_verifie} onClick={() => setCreer(true)}>
                Créer un carnet
              </Bouton>
            }
          >
            Vous y consignerez vos séances de lecture : pages lues, résumé, ressenti.
          </EtatVide>
        )
      ) : (
        <ul className="cascade grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-8 gap-y-11">
          {data.map((carnet) => (
            <li key={carnet.id}>
              <CarteCarnet carnet={carnet} />
            </li>
          ))}
        </ul>
      )}

      <Modale ouverte={creer} onFermer={() => setCreer(false)} titre="Nouveau carnet">
        <FormulaireCarnet
          enCours={creation.isPending}
          libelleEnvoi="Créer le carnet"
          onAnnuler={() => setCreer(false)}
          onEnvoyer={async (donnees) => {
            const carnet = await creation.mutateAsync(donnees)
            setCreer(false)
            navigate(`/carnets/${carnet.id}`)
          }}
        />
      </Modale>
    </>
  )
}
