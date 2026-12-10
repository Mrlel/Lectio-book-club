import { clsx } from 'clsx'
import Markdown from 'react-markdown'
import type { Components } from 'react-markdown'

/**
 * Markdown restreint des notes (décision D10) : pas de HTML brut, éléments
 * autorisés en liste blanche, liens neutralisés par la transformation d'URL
 * par défaut de react-markdown (javascript: et data: refusés).
 * Le gras (`**…**`) est rendu comme un passage surligné, à la manière de la
 * maquette : c'est la mise en valeur proposée par l'éditeur.
 */
const ELEMENTS = ['p', 'strong', 'em', 'ul', 'ol', 'li', 'blockquote', 'br', 'a', 'code']

const COMPOSANTS: Components = {
  strong: ({ children }) => <mark>{children}</mark>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className="underline">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-encre pl-4 italic">{children}</blockquote>
  ),
  ul: ({ children }) => <ul className="list-disc pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-6">{children}</ol>,
  code: ({ children }) => (
    <code className="bg-fond-doux px-1 font-mono text-[0.85em]">{children}</code>
  ),
}

export function TexteMarkdown({ texte, className }: { texte: string; className?: string }) {
  return (
    <div className={clsx('flex flex-col gap-3 font-lecture', className)}>
      <Markdown allowedElements={ELEMENTS} unwrapDisallowed skipHtml components={COMPOSANTS}>
        {texte}
      </Markdown>
    </div>
  )
}
