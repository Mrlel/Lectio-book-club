import '@tanstack/react-query'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /**
       * Message de confirmation (toast) après une action réussie : un texte,
       * ou une fonction des données renvoyées et des variables envoyées.
       */
      succes?: string | ((donnees: unknown, variables: unknown) => string | null)
    }
  }
}
