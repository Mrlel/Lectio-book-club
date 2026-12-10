import { clsx } from 'clsx'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BoutonLien } from '@/components/ui/Bouton'
import { Carte } from '@/components/ui/Carte'
import { ErreurChargement } from '@/components/ui/EnTetePage'
import { SqueletteChiffres, SqueletteListe, SqueletteLivreEnCours } from '@/components/ui/Squelette'
import { TexteMarkdown } from '@/components/ui/TexteMarkdown'
import { useUtilisateurConnecte } from '@/features/auth/session'
import { useBibliotheque } from '@/features/bibliotheque/api'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import { nomsAuteurs } from '@/features/bibliotheque/libelles'
import { decrire } from '@/features/notifications/texte'
import { PERIODES_OBJECTIF, valeurLisible } from '@/features/objectifs/libelles'
import { useNotes } from '@/features/notes/api'
import { dateLongue, dureeLisible, jourDuMois, pluriel, prenom, salutation } from '@/lib/format'
import type { EntreeBibliotheque, EvenementActivite, Objectif, Resume } from '@/types/api'
import { useResume } from './api'

const JOURS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const NOMBRES = [
  'Zéro',
  'Un',
  'Deux',
  'Trois',
  'Quatre',
  'Cinq',
  'Six',
  'Sept',
  'Huit',
  'Neuf',
  'Dix',
  'Onze',
  'Douze',
]
const formatMois = new Intl.DateTimeFormat('fr-FR', { month: 'long' })
const formatJourCourt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

/** « Six jours de lecture d’affilée » : en lettres jusqu'à douze, comme la maquette. */
function serieEnToutesLettres(jours: number): string {
  const nombre = NOMBRES[jours] ?? String(jours)

  return `${nombre} jour${jours > 1 ? 's' : ''} de lecture d’affilée.`
}

/**
 * « Aujourd'hui » (maquette) : mes chiffres réels, ma lecture en cours, ma
 * semaine, mes objectifs du mois et mon activité récente.
 */
export function TableauDeBordPage() {
  const utilisateur = useUtilisateurConnecte()
  const resume = useResume()
  const enCours = useBibliotheque({ statut: 'en_cours', tri: 'lecture', page: 1 })

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="etiquette text-encre-douce">Aujourd’hui</p>
          <h1 className="mt-3 titre-display text-[44px] leading-[1.02] sm:text-[56px]">
            {salutation()}, {prenom(utilisateur.nom)}.
          </h1>
          <p className="mt-3 max-w-[560px] text-lg text-encre-douce">
            {jourDuMois()}.
            {resume.data && resume.data.serie > 0 && ` ${serieEnToutesLettres(resume.data.serie)}`}
          </p>
        </div>
        <BoutonLien to="/seances/nouvelle">
          Nouvelle séance
          <ArrowRight aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
        </BoutonLien>
      </header>

      {resume.isPending ? (
        <SqueletteChiffres />
      ) : resume.isError ? (
        <ErreurChargement
          message={resume.error.message}
          onReessayer={() => void resume.refetch()}
        />
      ) : (
        <Chiffres resume={resume.data} />
      )}

      <div className="flex flex-wrap items-start gap-14">
        <Carte
          titre="En cours"
          aparte={enCours.data && pluriel(enCours.data.compteurs.en_cours, 'livre')}
          className="min-w-0 flex-[7_1_540px]"
        >
          {enCours.isPending ? (
            <SqueletteLivreEnCours />
          ) : enCours.isError ? (
            <ErreurChargement
              message={enCours.error.message}
              onReessayer={() => void enCours.refetch()}
            />
          ) : enCours.data.data.length === 0 ? (
            <div className="flex flex-col items-start gap-4">
              <p className="font-lecture text-lg text-encre-douce">
                Aucune lecture en cours. Choisissez un livre de votre bibliothèque, ou ajoutez-en
                un.
              </p>
              <div className="flex flex-wrap gap-3">
                <BoutonLien to="/bibliotheque?statut=a_lire" variante="secondaire">
                  Mes livres à lire
                </BoutonLien>
                <BoutonLien to="/bibliotheque/ajouter" variante="fantome">
                  Ajouter un livre
                </BoutonLien>
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              <LivreEnCours entree={enCours.data.data[0]!} />
              {enCours.data.data.slice(1, 4).map((entree) => (
                <LigneEnCours key={entree.id} entree={entree} />
              ))}
            </div>
          )}
        </Carte>

        <div className="flex min-w-0 flex-[4_1_300px] flex-col gap-11">
          {resume.data && <Semaine resume={resume.data} />}
          {resume.data && <Objectifs objectifs={resume.data.objectifs} />}
        </div>
      </div>

      {resume.isPending ? (
        <SqueletteListe nombre={3} libelle="Chargement de l’activité…" />
      ) : (
        resume.data && <Activite evenements={resume.data.activite} />
      )}
    </>
  )
}

function Chiffres({ resume }: { resume: Resume }) {
  const heures = Math.floor(resume.minutes / 60)
  const chiffres = [
    {
      valeur: resume.livres.termines,
      unite: '',
      libelle: resume.livres.termines > 1 ? 'livres lus' : 'livre lu',
    },
    {
      valeur: heures > 0 ? heures : resume.minutes,
      unite: heures > 0 ? 'h' : 'min',
      libelle: 'de lecture',
    },
    { valeur: resume.notes, unite: '', libelle: resume.notes > 1 ? 'notes' : 'note' },
    {
      valeur: resume.vocabulaire.total,
      unite: '',
      libelle: resume.vocabulaire.total > 1 ? 'mots appris' : 'mot appris',
    },
  ]
  const details = [
    `${resume.livres.en_cours} en cours`,
    `${resume.livres.a_lire} à lire`,
    pluriel(resume.seances, 'séance'),
    pluriel(resume.communautes, 'communauté'),
  ]

  return (
    <div>
      <dl className="cascade grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-y-6 border-t-2 border-encre pt-5.5">
        {chiffres.map(({ valeur, unite, libelle }) => (
          <div key={libelle} className="flex flex-col-reverse border-l border-ligne pl-5.5">
            <dt className="mt-2.5 etiquette text-encre-douce">{libelle}</dt>
            <dd className="text-[60px] leading-none font-medium tracking-[-0.055em] sm:text-[76px]">
              {valeur.toLocaleString('fr-FR')}
              {unite && (
                <span className="ml-1 text-[28px] tracking-[-0.02em] text-encre-douce">
                  {unite}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 etiquette text-encre-douce">{details.join(' · ')}</p>
    </div>
  )
}

/**
 * Réglette de progression (maquette) : des segments, un plus haut tous les
 * six, remplis à l'accent jusqu'à la page atteinte.
 */
function Reglette({
  pourcentage,
  segments,
  hauteurs,
  libelle,
}: {
  pourcentage: number
  segments: number
  hauteurs: [number, number]
  libelle: string
}) {
  const remplis = Math.round((pourcentage / 100) * segments)

  return (
    <div className="relative">
      <progress max={100} value={pourcentage} aria-label={libelle} className="sr-only" />
      <div aria-hidden="true" className="flex items-end gap-[3px]">
        {Array.from({ length: segments }, (_, index) => (
          <span
            key={index}
            className={clsx('flex-1', index < remplis ? 'bg-accent' : 'bg-ligne')}
            style={{ height: index % 6 === 0 ? hauteurs[1] : hauteurs[0] }}
          />
        ))}
      </div>
    </div>
  )
}

function LivreEnCours({ entree }: { entree: EntreeBibliotheque }) {
  const { livre } = entree
  const derniere = useNotes({ livre: livre.id, per_page: 1 })
  const note = derniere.data?.data[0]
  const progression = entree.progression ?? 0

  return (
    <article className="flex flex-wrap gap-8">
      <Link to={`/bibliotheque/${entree.id}`} tabIndex={-1} aria-hidden="true" className="shrink-0">
        {/* Plus petite sur téléphone : le titre reste visible sans défiler. */}
        <Couverture livre={livre} largeur={200} className="max-sm:w-32!" />
      </Link>
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5">
        {entree.commence_le && (
          <p className="etiquette text-encre-douce">
            Depuis le {dateLongue(entree.commence_le).replace(/ \d{4}$/, '')}
          </p>
        )}
        <h3 className="text-[30px] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[36px]">
          <Link to={`/bibliotheque/${entree.id}`} className="text-encre hover:text-accent">
            {livre.titre}
          </Link>
        </h3>
        <p className="text-[17px] text-encre-douce">{nomsAuteurs(livre.auteurs)}</p>
        <div className="mt-1.5">
          <Reglette
            pourcentage={progression}
            segments={48}
            hauteurs={[13, 22]}
            libelle={`Progression de ${livre.titre}`}
          />
          <div className="mt-2.5 flex justify-between gap-3">
            <span className="etiquette">
              p. {entree.page_actuelle}
              {livre.nombre_pages ? ` / ${livre.nombre_pages}` : ''}
            </span>
            {entree.progression !== null && (
              <span className="etiquette text-encre-douce">{progression} %</span>
            )}
          </div>
        </div>
        {note && (
          <div className="my-1.5 border-l-2 border-encre pl-4">
            <p className="etiquette text-encre-douce">
              Dernière note{note.page !== null && ` · p. ${note.page}`}
            </p>
            <TexteMarkdown
              texte={note.contenu}
              className="mt-2 line-clamp-4 font-lecture text-[19px] leading-normal"
            />
          </div>
        )}
        <div>
          {/* Avec un PDF, on reprend dans le lecteur (qui propose ensuite d'enregistrer la séance). */}
          <BoutonLien
            to={
              entree.fichier
                ? `/bibliotheque/${entree.id}/lire`
                : `/seances/nouvelle?livre=${entree.id}`
            }
          >
            Reprendre la lecture
            <ArrowRight aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
          </BoutonLien>
        </div>
      </div>
    </article>
  )
}

function LigneEnCours({ entree }: { entree: EntreeBibliotheque }) {
  const progression = entree.progression ?? 0

  return (
    <article className="mt-7 flex flex-wrap items-center gap-5 border-t border-ligne pt-5">
      <Couverture livre={entree.livre} largeur={48} />
      <div className="min-w-0 flex-[1_1_180px]">
        <h3 className="text-lg font-semibold">
          <Link to={`/bibliotheque/${entree.id}`} className="text-encre hover:text-accent">
            {entree.livre.titre}
          </Link>
        </h3>
        <p className="text-encre-douce">{nomsAuteurs(entree.livre.auteurs)}</p>
      </div>
      <div className="w-40">
        <Reglette
          pourcentage={progression}
          segments={24}
          hauteurs={[8, 14]}
          libelle={`Progression de ${entree.livre.titre}`}
        />
      </div>
      <span className="etiquette">{entree.progression !== null ? `${progression} %` : '—'}</span>
    </article>
  )
}

function Semaine({ resume }: { resume: Resume }) {
  const maximum = Math.max(...resume.semaine.map((jour) => jour.minutes), 1)
  const pages = resume.semaine.reduce((total, jour) => total + jour.pages, 0)
  const minutes = resume.semaine.reduce((total, jour) => total + jour.minutes, 0)
  const dernier = resume.semaine.length - 1

  return (
    <Carte titre="Cette semaine" aparte={pluriel(pages, 'page')}>
      <figure>
        <div aria-hidden="true" className="flex h-[190px] items-end gap-1.5">
          {resume.semaine.map((jour, index) => {
            const date = new Date(`${jour.date}T12:00:00`)
            const aujourdhui = index === dernier

            return (
              <div key={jour.date} className="flex flex-1 flex-col items-center justify-end gap-2">
                <span className="h-[15px] etiquette text-accent">
                  {aujourdhui && jour.minutes > 0 ? dureeLisible(jour.minutes) : ''}
                </span>
                <div
                  className={clsx('w-3', aujourdhui ? 'bg-accent' : 'bg-encre')}
                  style={{ height: `${Math.round((jour.minutes / maximum) * 136)}px` }}
                />
                <span className={clsx('etiquette', aujourdhui ? 'text-encre' : 'text-encre-douce')}>
                  {JOURS[date.getDay()]}
                </span>
              </div>
            )
          })}
        </div>
        <figcaption className="sr-only">
          {minutes > 0
            ? `${minutes} minutes de lecture sur les sept derniers jours : ${resume.semaine
                .map(
                  (jour) =>
                    `${new Date(`${jour.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long' })} ${jour.minutes} min`,
                )
                .join(', ')}.`
            : 'Aucune lecture enregistrée ces sept derniers jours.'}
        </figcaption>
      </figure>
    </Carte>
  )
}

const NOMS_COURTS: Record<Objectif['type'], string> = {
  livres: 'Livres',
  pages: 'Pages',
  minutes: 'Minutes',
  mots: 'Nouveaux mots',
  seances: 'Séances',
}

/** « Livres ce mois », « Pages cette semaine », « Minutes aujourd’hui ». */
function libelleObjectif(objectif: Objectif): string {
  const periode =
    objectif.periode === 'mois' ? 'ce mois' : PERIODES_OBJECTIF[objectif.periode].courante

  return `${NOMS_COURTS[objectif.type]} ${periode}`
}

function Objectifs({ objectifs }: { objectifs: Objectif[] }) {
  const [mois] = useState(() => formatMois.format(new Date()))

  return (
    <Carte titre={`Objectifs de ${mois}`}>
      {objectifs.length === 0 ? (
        <div className="flex flex-col items-start gap-4 border-t border-ligne pt-3">
          <p className="text-encre-douce">
            Vingt minutes par jour, deux livres par mois : fixez-vous un rythme, Lectorum compte
            pour vous.
          </p>
          <BoutonLien to="/objectifs" variante="secondaire">
            Me fixer un objectif
          </BoutonLien>
        </div>
      ) : (
        <ul className="-mt-2.5">
          {objectifs.map((objectif) => {
            const courante = objectif.courante

            return (
              <li key={objectif.id} className="border-t border-ligne py-3">
                <Link to={`/objectifs/${objectif.id}`} className="block text-encre no-underline">
                  <span className="mb-2.5 flex justify-between gap-3">
                    <span className="font-medium">{libelleObjectif(objectif)}</span>
                    {courante && (
                      <span className="etiquette text-encre">
                        {valeurLisible(objectif.type, courante.valeur)} /{' '}
                        {valeurLisible(objectif.type, courante.cible)}
                      </span>
                    )}
                  </span>
                  {courante && (
                    <progress
                      max={100}
                      value={courante.pourcentage}
                      aria-label={`${libelleObjectif(objectif)} : ${courante.pourcentage} %`}
                      className={clsx(
                        'block h-[3px] w-full appearance-none overflow-hidden bg-piste [&::-webkit-progress-bar]:bg-piste',
                        courante.atteint
                          ? '[&::-moz-progress-bar]:bg-accent [&::-webkit-progress-value]:bg-accent'
                          : '[&::-moz-progress-bar]:bg-encre [&::-webkit-progress-value]:bg-encre',
                      )}
                    />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Carte>
  )
}

/** « Auj. · 16 h », « Hier · 21 h », « 7 déc. · 9 h ». */
function moment(iso: string, maintenant: Date): string {
  const date = new Date(iso)
  const jour = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const aujourdhui = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())
  const ecart = Math.round((aujourdhui.getTime() - jour.getTime()) / 86_400_000)
  const quand = ecart === 0 ? 'Auj.' : ecart === 1 ? 'Hier' : formatJourCourt.format(date)

  return `${quand} · ${date.getHours()} h`
}

const ETIQUETTES: Record<EvenementActivite['type'], string> = {
  seance: 'Séance',
  mots: 'Mots',
  note: 'Note',
  citation: 'Citation',
  cercle: 'Cercle',
}

function TexteEvenement({ evenement }: { evenement: EvenementActivite }) {
  switch (evenement.type) {
    case 'seance':
      return (
        <>
          Séance de {dureeLisible(evenement.minutes)} sur <em>{evenement.livre}</em>
        </>
      )
    case 'mots':
      return (
        <>
          {evenement.nombre > 1
            ? `${evenement.nombre} mots ajoutés au vocabulaire`
            : 'Un mot ajouté au vocabulaire'}
        </>
      )
    case 'note':
    case 'citation':
      return (
        <>
          {evenement.type === 'note' ? 'Note enregistrée' : 'Citation enregistrée'}
          {evenement.page !== null ? `, page ${evenement.page}` : ''} · <em>{evenement.livre}</em>
        </>
      )
    case 'cercle':
      return <>{decrire(evenement.notification).texte}</>
  }
}

function Activite({ evenements }: { evenements: EvenementActivite[] }) {
  const [maintenant] = useState(() => new Date())

  return (
    <Carte titre="Activité récente">
      {evenements.length === 0 ? (
        <p className="border-t border-ligne pt-3.5 text-encre-douce">
          Vos séances, notes et mots apparaîtront ici.
        </p>
      ) : (
        <ul className="-mt-3.5">
          {evenements.map((evenement, index) => {
            const lien =
              evenement.type === 'cercle' ? decrire(evenement.notification).lien : evenement.lien

            return (
              <li
                key={`${evenement.type}-${evenement.quand}-${index}`}
                className="grid grid-cols-[88px_1fr_auto] items-baseline gap-4 border-t border-ligne py-[15px] sm:grid-cols-[120px_1fr_auto]"
              >
                <time dateTime={evenement.quand} className="etiquette text-encre-douce">
                  {moment(evenement.quand, maintenant)}
                </time>
                {lien ? (
                  <Link to={lien} className="text-base text-encre no-underline hover:text-accent">
                    <TexteEvenement evenement={evenement} />
                  </Link>
                ) : (
                  <span className="text-base">
                    <TexteEvenement evenement={evenement} />
                  </span>
                )}
                <span className="etiquette text-encre">{ETIQUETTES[evenement.type]}</span>
              </li>
            )
          })}
        </ul>
      )}
    </Carte>
  )
}
