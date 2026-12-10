import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { toast } from '@/lib/toast'
import { serveurTest } from './serveur'

/*
 * MSW intercepte les requêtes HTTP pendant les tests uniquement : il simule
 * les réponses de l'API pour tester l'interface de façon isolée. Il n'est
 * jamais chargé dans l'application.
 */
beforeAll(() => serveurTest.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  serveurTest.resetHandlers()
  cleanup()
  // Les messages éphémères sont globaux : chaque test repart d'une pile vide.
  toast.vider()
})
afterAll(() => serveurTest.close())
