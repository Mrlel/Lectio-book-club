import { Link } from 'react-router'
import { Couverture } from '@/features/bibliotheque/components/Couverture'
import { TexteMarkdown } from '@/components/ui/TexteMarkdown'
import type { Citation, Note } from '@/types/api'
import { libellePortee, libelleType } from '../libelles'

/**
 * Note en liste (maquette « Fiche livre ») : colonne d'étiquettes (page,
 * catégorie, portée) puis le texte en Literata.
 */
export function LigneNote({ note, avecLivre = false }: { note: Note; avecLivre?: boolean }) {
  return (
    <article className="grid gap-x-6 gap-y-2 border-t border-ligne py-6.5 sm:grid-cols-[132px_1fr]">
      <Etiquettes page={note.page} details={[libelleType(note.type), libellePortee(note)]} />
      <div className="flex min-w-0 flex-col gap-2.5">
        {(avecLivre || note.titre || note.auteur) && (
          <p className="flex flex-wrap items-center gap-x-1 text-[15px] text-encre-douce">
            {avecLivre && <Couverture livre={note.livre} largeur={28} className="mr-2" />}
            {note.titre && <span className="font-semibold text-encre">{note.titre}</span>}
            {note.titre && (avecLivre || note.auteur) && ' · '}
            {avecLivre && <em>{note.livre.titre}</em>}
            {note.auteur && (
              <>
                {avecLivre && ' · '}
                par {note.auteur.nom}
              </>
            )}
          </p>
        )}
        <TexteMarkdown texte={note.contenu} className="text-[21px] leading-[1.55]" />
        <div className="flex flex-wrap gap-x-5">
          {note.categorie && (
            <span className="etiquette text-encre-douce"># {note.categorie.nom}</span>
          )}
          {note.est_auteur && (
            <Link
              to={`/notes/${note.id}/modifier`}
              className="etiquette text-encre-douce"
              aria-label={`Modifier la note${note.page !== null ? ` de la page ${note.page}` : ''}`}
            >
              Modifier
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

export function LigneCitation({
  citation,
  avecLivre = false,
}: {
  citation: Citation
  avecLivre?: boolean
}) {
  return (
    <article className="grid gap-x-6 gap-y-2 border-t border-ligne py-6.5 sm:grid-cols-[132px_1fr]">
      <Etiquettes page={citation.page} details={['Citation', libellePortee(citation)]} />
      <figure className="flex min-w-0 flex-col gap-2.5">
        <blockquote className="font-lecture text-[21px] leading-[1.55] italic">
          « {citation.texte} »
        </blockquote>
        <figcaption className="flex flex-wrap items-center gap-x-1 text-encre-douce">
          {avecLivre && <Couverture livre={citation.livre} largeur={28} className="mr-2" />}—{' '}
          {citation.attribution}
          {avecLivre && (
            <>
              , <cite>{citation.livre.titre}</cite>
            </>
          )}
          {citation.auteur && <> · relevée par {citation.auteur.nom}</>}
        </figcaption>
        {citation.commentaire && <p className="text-[15px]">{citation.commentaire}</p>}
        {citation.est_auteur && (
          <Link
            to={`/citations/${citation.id}/modifier`}
            className="self-start etiquette text-encre-douce"
            aria-label="Modifier la citation"
          >
            Modifier
          </Link>
        )}
      </figure>
    </article>
  )
}

function Etiquettes({ page, details }: { page: number | null; details: string[] }) {
  return (
    <div className="flex flex-row flex-wrap gap-x-4 gap-y-2 sm:flex-col">
      <span className="etiquette text-encre">{page !== null ? `p. ${page}` : 's. p.'}</span>
      {details.map((detail) => (
        <span key={detail} className="etiquette text-encre-douce">
          {detail}
        </span>
      ))}
    </div>
  )
}
