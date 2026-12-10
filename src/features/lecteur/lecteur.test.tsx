import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { api, page as pageApi, simulerSession, unCarnet, uneEntree, unLivre } from '@/test/donnees'
import { rendreApplication } from '@/test/rendu'
import { serveurTest } from '@/test/serveur'
import type { EntreeBibliotheque } from '@/types/api'

/*
 * PDF.js et page-flip ne fonctionnent pas dans jsdom (canevas, worker) : on
 * les remplace par des doublures qui reproduisent leur contrat.
 */
const livresOuverts: LivreFactice[] = []
const ouverture = vi.hoisted(() => ({ erreur: null as Error | null, pages: 12 }))

class LivreFactice {
  courante: number
  rappels: Record<string, (e: { data: unknown }) => void> = {}
  detruit = false
  constructor(_element: HTMLElement, reglages: { startPage: number }) {
    this.courante = reglages.startPage
    livresOuverts.push(this)
  }
  loadFromHTML() {}
  on(nom: string, rappel: (e: { data: unknown }) => void) {
    this.rappels[nom] = rappel
    return this
  }
  private aller(index: number) {
    this.courante = index
    this.rappels.flip?.({ data: index })
  }
  flipNext() {
    this.aller(this.courante + 1)
  }
  flipPrev() {
    this.aller(this.courante - 1)
  }
  flip(index: number) {
    this.aller(index)
  }
  turnToPage(index: number) {
    this.courante = index
  }
  getCurrentPageIndex() {
    return this.courante
  }
  getOrientation() {
    return 'portrait'
  }
  getBoundsRect() {
    return { left: 0, top: 0, width: 400, height: 600, pageWidth: 400 }
  }
  destroy() {
    this.detruit = true
  }
}

vi.mock('page-flip', () => ({ PageFlip: LivreFactice }))

vi.mock('@/features/lecteur/pdf', () => ({
  ouvrirPdf: () => {
    const page = {
      getViewport: () => ({ width: 400, height: 600 }),
      cleanup: () => undefined,
    }
    return {
      onProgress: null,
      promise: ouverture.erreur
        ? Promise.reject(ouverture.erreur)
        : Promise.resolve({ numPages: ouverture.pages, getPage: async () => page }),
      destroy: async () => undefined,
    }
  },
  rendrePage: () => ({ promise: Promise.resolve(), cancel: () => undefined }),
  viderCanevas: () => undefined,
  estAnnulation: () => false,
  messageErreurPdf: (e: Error) =>
    e.name === 'InvalidPDFException'
      ? 'Ce fichier est endommagé ou n’est pas un PDF valide.'
      : 'Erreur',
  couvertureDepuisPdf: async () => new File(['jpeg'], 'couverture.jpg', { type: 'image/jpeg' }),
  nombrePagesPdf: async () => 212,
}))

const avecFichier = (page: number | null = null): EntreeBibliotheque =>
  uneEntree({
    fichier: {
      nom: 'une-si-longue-lettre.pdf',
      taille: 2_400_000,
      ajoute_le: '2026-12-09T10:00:00+00:00',
      page,
    },
  })

/** Nom du fichier d'un champ multipart (le File de jsdom n'est pas relu par undici). */
const nomEnvoye = (corps: string, champ: string) =>
  new RegExp(`name="${champ}"; filename="([^"]+)"`).exec(corps)?.[1] ?? ''

function servirEntree(entree: EntreeBibliotheque) {
  serveurTest.use(
    mswHttp.get(api(`/my-library/${entree.id}`), () => HttpResponse.json({ data: entree })),
  )
}

beforeEach(() => {
  livresOuverts.length = 0
  ouverture.erreur = null
  ouverture.pages = 12
})

describe('Fichier PDF d’un livre', () => {
  it('propose de lire le livre, ou de déposer son PDF', async () => {
    simulerSession()
    servirEntree(avecFichier(37))
    rendreApplication('/bibliotheque/e-1')

    expect(
      await screen.findByRole('link', { name: /reprendre la lecture · p\. 37/i }),
    ).toHaveAttribute('href', '/bibliotheque/e-1/lire')
  })

  it('dépose un PDF et en tire la couverture d’une fiche qui n’en a pas', async () => {
    simulerSession()
    let entree = uneEntree({ livre: unLivre({ couverture_url: null }) })
    serveurTest.use(mswHttp.get(api('/my-library/e-1'), () => HttpResponse.json({ data: entree })))
    const envois: string[] = []
    serveurTest.use(
      mswHttp.post(api('/my-library/e-1/file'), async ({ request }) => {
        envois.push(nomEnvoye(await request.text(), 'fichier'))
        entree = avecFichier()
        return HttpResponse.json({ data: entree.fichier }, { status: 201 })
      }),
      mswHttp.post(api('/books/l-1/cover'), async ({ request }) => {
        envois.push(nomEnvoye(await request.text(), 'couverture'))
        return HttpResponse.json({ data: unLivre() })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1?onglet=suivi')

    await utilisateur.upload(
      await screen.findByLabelText('Choisir un PDF'),
      new File(['%PDF-1.4'], 'une-si-longue-lettre.pdf', { type: 'application/pdf' }),
    )

    expect(await screen.findByText('une-si-longue-lettre.pdf')).toBeInTheDocument()
    expect(envois).toEqual(['une-si-longue-lettre.pdf', 'couverture.jpg'])
    expect(screen.getByRole('link', { name: 'Lire le livre' })).toBeInTheDocument()
  })

  it('complète le nombre de pages de la fiche depuis le PDF, sans écraser celui connu', async () => {
    simulerSession()
    let entree = uneEntree({ livre: unLivre({ nombre_pages: null }) })
    const modifications: unknown[] = []
    serveurTest.use(
      mswHttp.get(api('/my-library/e-1'), () => HttpResponse.json({ data: entree })),
      mswHttp.post(api('/my-library/e-1/file'), () => {
        entree = avecFichier()
        return HttpResponse.json({ data: entree.fichier }, { status: 201 })
      }),
      mswHttp.patch(api('/books/l-1'), async ({ request }) => {
        modifications.push(await request.json())
        return HttpResponse.json({ data: unLivre({ nombre_pages: 212 }) })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1?onglet=suivi')

    await utilisateur.upload(
      await screen.findByLabelText('Choisir un PDF'),
      new File(['%PDF-1.4'], 'une-si-longue-lettre.pdf', { type: 'application/pdf' }),
    )

    expect(await screen.findByText('une-si-longue-lettre.pdf')).toBeInTheDocument()
    expect(modifications).toEqual([{ nombre_pages: 212 }])
  })

  it('refuse un fichier qui n’est pas un PDF', async () => {
    simulerSession()
    servirEntree(uneEntree())
    const utilisateur = userEvent.setup({ applyAccept: false })
    rendreApplication('/bibliotheque/e-1?onglet=suivi')

    await utilisateur.upload(
      await screen.findByLabelText('Choisir un PDF'),
      new File(['texte'], 'notes.txt', { type: 'text/plain' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Choisissez un fichier PDF.')
  })
})

describe('Lecteur', () => {
  it('reprend à la page mémorisée et tourne les pages (boutons, clavier, saisie)', async () => {
    simulerSession()
    servirEntree(avecFichier(5))
    const positions: number[] = []
    serveurTest.use(
      mswHttp.put(api('/my-library/e-1/file/position'), async ({ request }) => {
        positions.push(((await request.json()) as { page: number }).page)
        return HttpResponse.json({ data: null })
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1/lire')

    const saisie = await screen.findByLabelText('Aller à la page')
    expect(saisie).toHaveValue(5)
    expect(screen.getByRole('region', { name: 'Livre, page 5 sur 12' })).toBeInTheDocument()
    expect(livresOuverts[0]?.courante).toBe(4)

    await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    expect(saisie).toHaveValue(6)

    await utilisateur.keyboard('{ArrowLeft}')
    expect(saisie).toHaveValue(5)

    await utilisateur.clear(saisie)
    await utilisateur.type(saisie, '11{Enter}')
    expect(livresOuverts[0]?.courante).toBe(10)
    expect(saisie).toHaveValue(11)

    await waitFor(() => expect(positions).toEqual([5]), { timeout: 2000 })
  })

  it('agrandit le texte de la page courante, tourne les pages et revient au livre', async () => {
    simulerSession()
    servirEntree(avecFichier(5))
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1/lire')

    const saisie = await screen.findByLabelText('Aller à la page')
    await utilisateur.click(screen.getByRole('button', { name: 'Agrandir le texte' }))

    expect(await screen.findByLabelText('Page 5 agrandie')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Zoom 125 %/ })).toBeInTheDocument()
    await utilisateur.click(screen.getByRole('button', { name: 'Agrandir le texte' }))
    expect(screen.getByRole('button', { name: /Zoom 150 %/ })).toBeInTheDocument()

    // Les pages se tournent une à une, le livre caché suit.
    await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    expect(saisie).toHaveValue(6)
    expect(screen.getByLabelText('Page 6 agrandie')).toBeInTheDocument()
    expect(livresOuverts[0]?.courante).toBe(5)

    // « 0 » : retour au livre entier, à la même page.
    await utilisateur.keyboard('0')
    expect(screen.queryByLabelText('Page 6 agrandie')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Zoom 100 %/ })).toBeDisabled()
    expect(saisie).toHaveValue(6)
  })

  it('explique pourquoi un PDF ne s’ouvre pas et permet de réessayer', async () => {
    simulerSession()
    servirEntree(avecFichier())
    ouverture.erreur = Object.assign(new Error('invalide'), { name: 'InvalidPDFException' })
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1/lire')

    expect(
      await screen.findByText('Ce fichier est endommagé ou n’est pas un PDF valide.'),
    ).toBeInTheDocument()

    ouverture.erreur = null
    await utilisateur.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByLabelText('Aller à la page')).toHaveValue(1)
  })

  it('invite à déposer le PDF quand le livre n’en a pas', async () => {
    simulerSession()
    servirEntree(uneEntree())
    rendreApplication('/bibliotheque/e-1/lire')

    expect(await screen.findByText('Aucun fichier pour ce livre')).toBeInTheDocument()
    await act(async () => undefined)
  })
})

describe('Séance mesurée par le lecteur', () => {
  let maintenant = 0
  /** Fait passer le temps sans attendre (Date.now est figé par le test). */
  const avancer = (minutes: number) => {
    maintenant += minutes * 60_000
  }

  beforeEach(() => {
    maintenant = new Date('2026-12-09T20:00:00').getTime()
    vi.spyOn(Date, 'now').mockImplementation(() => maintenant)
    localStorage.clear()
    serveurTest.use(
      mswHttp.put(api('/my-library/e-1/file/position'), () => HttpResponse.json({ data: null })),
      mswHttp.get(api('/notebooks'), () => HttpResponse.json({ data: [unCarnet()] })),
      mswHttp.get(api('/my-library/e-1/sessions'), () => HttpResponse.json(pageApi([]))),
    )
  })

  afterEach(() => vi.restoreAllMocks())

  it('propose la séance préremplie (temps actif, pages lues) et l’enregistre', async () => {
    simulerSession()
    servirEntree(avecFichier(5))
    let corps: Record<string, unknown> | null = null
    serveurTest.use(
      mswHttp.post(api('/notebooks/k-1/sessions'), async ({ request }) => {
        corps = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: { id: 's-1' } }, { status: 201 })
      }),
    )
    const utilisateur = userEvent.setup({ advanceTimers: () => undefined })
    rendreApplication('/bibliotheque/e-1/lire')
    await screen.findByLabelText('Aller à la page')

    for (let tour = 0; tour < 3; tour++) {
      avancer(4)
      await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    }
    // Une longue absence (onglet ouvert, lecteur parti) ne compte pas.
    avancer(45)
    await utilisateur.click(screen.getByRole('button', { name: 'Terminer la séance' }))

    const modale = await screen.findByRole('dialog', { name: 'Enregistrer cette séance ?' })
    expect(within(modale).getByLabelText('Durée (min)')).toHaveValue(12)
    expect(within(modale).getByLabelText('De la page')).toHaveValue(5)
    expect(within(modale).getByLabelText('À la page')).toHaveValue(8)
    expect(await within(modale).findByLabelText('Carnet')).toHaveValue('k-1')

    await utilisateur.click(within(modale).getByRole('button', { name: 'Enregistrer la séance' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(corps).toMatchObject({
      livre_bibliotheque_id: 'e-1',
      date_lecture: '2026-12-09',
      heure_debut: '20:00',
      page_debut: 5,
      page_fin: 8,
      duree_minutes: 12,
      livre_termine: false,
    })
  })

  it('propose la séance en quittant le livre, et laisse partir sans l’enregistrer', async () => {
    simulerSession()
    servirEntree(avecFichier(5))
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/bibliotheque/e-1/lire')
    await screen.findByLabelText('Aller à la page')

    avancer(3)
    await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    await utilisateur.click(screen.getByRole('link', { name: 'Revenir à la fiche du livre' }))

    const modale = await screen.findByRole('dialog', { name: 'Enregistrer cette séance ?' })
    expect(routeur.state.location.pathname).toBe('/bibliotheque/e-1/lire')

    await utilisateur.click(within(modale).getByRole('button', { name: 'Ne pas enregistrer' }))
    await waitFor(() => expect(routeur.state.location.pathname).toBe('/bibliotheque/e-1'))
  })

  it('ne retient pas un livre simplement feuilleté', async () => {
    simulerSession()
    servirEntree(avecFichier(5))
    const utilisateur = userEvent.setup()
    const { routeur } = rendreApplication('/bibliotheque/e-1/lire')
    await screen.findByLabelText('Aller à la page')

    avancer(1)
    await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    await utilisateur.click(screen.getByRole('link', { name: 'Revenir à la fiche du livre' }))

    await waitFor(() => expect(routeur.state.location.pathname).toBe('/bibliotheque/e-1'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('retrouve une lecture interrompue par la fermeture de l’onglet', async () => {
    simulerSession()
    servirEntree(avecFichier(5))
    localStorage.setItem(
      'lectio.lecture-en-cours.e-1',
      JSON.stringify({
        debut: '2026-12-08T21:30:00.000Z',
        minutes: 18,
        pageDebut: 2,
        pageFin: 9,
        totalPages: 12,
      }),
    )
    const utilisateur = userEvent.setup()
    rendreApplication('/bibliotheque/e-1/lire')

    const modale = await screen.findByRole('dialog', { name: 'Lecture non enregistrée' })
    expect(within(modale).getByLabelText('Durée (min)')).toHaveValue(18)

    await utilisateur.click(within(modale).getByRole('button', { name: 'Ne pas enregistrer' }))
    expect(localStorage.getItem('lectio.lecture-en-cours.e-1')).toBeNull()
  })
})
