import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'

/**
 * Ressources de PDF.js servies sous « /pdfjs/ » : tables de caractères (textes
 * CJK), polices standard (PDF sans polices intégrées), décodeurs d'images
 * JPEG 2000 / JBIG2 et profils de couleur. Le moteur de scripts (QuickJS)
 * n'est pas publié : Lectio n'exécute jamais le JavaScript d'un PDF.
 */
const RACINE = join(import.meta.dirname, 'node_modules', 'pdfjs-dist')
const DOSSIERS = ['cmaps', 'standard_fonts', 'wasm', 'iccs']
const EXCLUS = /quickjs|LICENSE/i

function fichiers(): string[] {
  const liste: string[] = []
  const parcourir = (dossier: string) => {
    for (const nom of readdirSync(dossier)) {
      const chemin = join(dossier, nom)
      if (statSync(chemin).isDirectory()) parcourir(chemin)
      else if (!EXCLUS.test(nom)) liste.push(relative(RACINE, chemin).split(sep).join('/'))
    }
  }
  DOSSIERS.forEach((dossier) => parcourir(join(RACINE, dossier)))

  return liste
}

const TYPES: Record<string, string> = {
  wasm: 'application/wasm',
  js: 'text/javascript',
  pfb: 'application/octet-stream',
  ttf: 'font/ttf',
  bcmap: 'application/octet-stream',
  icc: 'application/vnd.iccprofile',
}

export function ressourcesPdfjs(): Plugin {
  return {
    name: 'lectio-ressources-pdfjs',
    configureServer(serveur) {
      const autorises = new Set(fichiers())
      serveur.middlewares.use('/pdfjs/', (requete, reponse, suite) => {
        const chemin = decodeURIComponent((requete.url ?? '').split('?')[0]!.replace(/^\//, ''))
        if (!autorises.has(chemin)) return suite()
        reponse.setHeader(
          'Content-Type',
          TYPES[chemin.split('.').pop() ?? ''] ?? 'application/octet-stream',
        )
        reponse.end(readFileSync(join(RACINE, chemin)))
      })
    },
    generateBundle() {
      for (const chemin of fichiers()) {
        this.emitFile({
          type: 'asset',
          fileName: `pdfjs/${chemin}`,
          source: readFileSync(join(RACINE, chemin)),
        })
      }
    },
  }
}
