/**
 * Publie l'interface construite (dist/) dans le dossier public de Laravel :
 * en production, un seul domaine sert l'API et l'application.
 * - index.html devient spa.html (servi par InterfaceController) ;
 * - les fichiers à nom haché (assets/) sont mis en cache un an ;
 * - les fichiers propres à Laravel (index.php, .htaccess, storage…) ne sont
 *   jamais touchés : seules les entrées présentes dans dist/ sont remplacées.
 */
import { cpSync, existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DIST = join(import.meta.dirname, '..', 'dist')
const PUBLIC = join(import.meta.dirname, '..', '..', 'backend', 'public')
const PROTEGES = new Set(['index.php', '.htaccess', 'storage', 'robots.txt', 'favicon.ico'])

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist/index.html introuvable : lancez d’abord « npm run build ».')
  process.exit(1)
}

for (const entree of readdirSync(DIST)) {
  const cible = join(PUBLIC, entree === 'index.html' ? 'spa.html' : entree)
  if (PROTEGES.has(entree)) {
    console.warn(`ignoré (fichier de Laravel) : ${entree}`)
    continue
  }
  rmSync(cible, { recursive: true, force: true })
  cpSync(join(DIST, entree), cible, { recursive: true })
}

writeFileSync(
  join(PUBLIC, 'assets', '.htaccess'),
  `# Noms hachés : le contenu d'un fichier ne change jamais, il peut rester en cache.
<IfModule mod_headers.c>
    Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`,
)

console.log(`Interface publiée dans ${PUBLIC}`)
