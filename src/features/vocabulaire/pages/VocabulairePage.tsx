import { clsx } from 'clsx'
import { BookA, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { SqueletteListe } from '@/components/ui/Squelette'
import { EnTetePage, ErreurChargement } from '@/components/ui/EnTetePage'
import { EtatVide } from '@/components/ui/EtatVide'
import { ChampRecherche, OngletsFiltre, Pagination } from '@/components/ui/Filtres'
import { Onglets } from '@/components/ui/Onglets'
import { pluriel } from '@/lib/format'
import { useDiffere } from '@/lib/useDiffere'
import type { StatutMot } from '@/types/api'
import { useVocabulaire } from '../api'
import { BarreMaitrise } from '../components/BarreMaitrise'
import { HistoriqueRevisions } from '../components/HistoriqueRevisions'
import { LigneMot } from '../components/LigneMot'
import { RevisionRapide } from '../components/RevisionRapide'
import { STATUTS_MOT } from '../libelles'

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('')

/** Mon vocabulaire : dictionnaire personnel, révision du jour, historique. */
export function VocabulairePage() {
  const [parametres, setParametres] = useSearchParams()
  const historique = parametres.get('onglet') === 'historique'
  const [saisie, setSaisie] = useState(parametres.get('q') ?? '')
  const q = useDiffere(saisie.trim(), 300)
  const statut = (parametres.get('statut') ?? '') as StatutMot | ''
  const lettre = parametres.get('lettre') ?? ''
  const page = Number(parametres.get('page')) || 1
  const mots = useVocabulaire({ q, statut, lettre, page })

  const changer = (cle: string, valeur: string) =>
    setParametres(
      (actuels) => {
        const suivants = new URLSearchParams(actuels)
        if (valeur) suivants.set(cle, valeur)
        else suivants.delete(cle)
        if (cle !== 'page') suivants.delete('page')
        return suivants
      },
      { replace: true },
    )

  const compteurs = mots.data?.compteurs
  const filtre = Boolean(q || statut || lettre)
  const vide = compteurs?.tous === 0

  return (
    <>
      <EnTetePage
        surtitre={compteurs ? pluriel(compteurs.tous, 'mot') : 'Mes mots'}
        titre="Vocabulaire"
        sousTitre="Les mots que vos livres vous ont offerts."
        actions={
          <BoutonLien
            to="/vocabulaire/nouveau"
            icone={<Plus aria-hidden="true" className="size-4.5" />}
          >
            Ajouter un mot
          </BoutonLien>
        }
      />

      <Onglets
        libelle="Vocabulaire"
        onglets={[
          { cle: 'mots', libelle: 'Mots', lien: '/vocabulaire', actif: !historique },
          {
            cle: 'historique',
            libelle: 'Historique',
            lien: '/vocabulaire?onglet=historique',
            actif: historique,
          },
        ]}
      />

      {historique ? (
        <HistoriqueRevisions />
      ) : (
        <div className="grid items-start gap-14 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {!vide && (
              <>
                <ChampRecherche
                  libelle="Rechercher un mot"
                  valeur={saisie}
                  onSaisie={setSaisie}
                  placeholder="Rechercher un mot ou une définition"
                />
                <nav
                  aria-label="Index alphabétique"
                  className="flex flex-wrap justify-between gap-1"
                >
                  {ALPHABET.map((initiale) => {
                    const presente = mots.data?.lettres.includes(initiale) ?? false
                    const active = lettre === initiale

                    return (
                      <button
                        key={initiale}
                        type="button"
                        disabled={!presente && !active}
                        aria-pressed={active}
                        aria-label={`Mots en ${initiale.toUpperCase()}`}
                        onClick={() => changer('lettre', active ? '' : initiale)}
                        className={clsx(
                          'flex size-8 items-center justify-center font-mono text-xs uppercase',
                          active
                            ? 'bg-encre text-white'
                            : presente
                              ? 'text-encre hover:text-accent'
                              : 'text-[#B5B5B0]',
                        )}
                      >
                        {initiale}
                      </button>
                    )
                  })}
                </nav>
                <OngletsFiltre
                  legende="Filtrer par statut"
                  valeur={statut}
                  onChange={(code) => changer('statut', code)}
                  options={[
                    { code: '' as const, libelle: 'Tous', compte: compteurs?.tous },
                    ...STATUTS_MOT.map((s) => ({
                      code: s.code,
                      libelle: s.libelle,
                      compte: compteurs?.[s.code],
                    })),
                  ]}
                />
              </>
            )}

            {mots.isPending ? (
              <SqueletteListe libelle="Chargement des mots…" />
            ) : mots.isError ? (
              <ErreurChargement
                message={mots.error.message}
                onReessayer={() => void mots.refetch()}
              />
            ) : vide ? (
              <EtatVide
                icone={BookA}
                titre="Votre dictionnaire est vide"
                actions={<BoutonLien to="/vocabulaire/nouveau">Ajouter mon premier mot</BoutonLien>}
              >
                Notez les mots rencontrés en lisant : leur définition, un exemple, le livre d’où ils
                viennent. Lectorum vous les fera réviser au bon moment.
              </EtatVide>
            ) : mots.data.data.length === 0 ? (
              <EtatVide icone={SearchX} titre="Aucun mot ne correspond">
                Modifiez la recherche ou les filtres.
              </EtatVide>
            ) : (
              <div className="flex flex-col gap-6">
                <ul
                  aria-busy={mots.isPlaceholderData || undefined}
                  className="cascade actualisation"
                >
                  {mots.data.data.map((mot) => (
                    <li key={mot.id}>
                      <LigneMot mot={mot} />
                    </li>
                  ))}
                </ul>
                <Pagination
                  page={mots.data.meta.current_page}
                  derniere={mots.data.meta.last_page}
                  onPage={(suivante) => changer('page', String(suivante))}
                />
              </div>
            )}
            {filtre && mots.data && mots.data.data.length > 0 && (
              <p className="etiquette text-encre-douce">
                {pluriel(mots.data.meta.total, 'mot')} sur {compteurs?.tous}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-11">
            <Carte
              titre="Révision"
              aparte={compteurs && `${pluriel(compteurs.a_revoir, 'mot')} à revoir`}
            >
              <RevisionRapide />
            </Carte>
            {compteurs && compteurs.tous > 0 && (
              <Carte titre="Maîtrise">
                <BarreMaitrise compteurs={compteurs} />
              </Carte>
            )}
          </div>
        </div>
      )}
    </>
  )
}
