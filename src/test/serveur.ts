import { setupServer } from 'msw/node'

/** Serveur MSW partagé par les tests ; chaque test déclare ses propres réponses. */
export const serveurTest = setupServer()
