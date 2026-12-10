/** Ressentis proposés en un geste ; le champ reste libre. */
export const RESSENTIS = ['Captivé', 'Ému', 'Pensif', 'Joyeux', 'Mitigé'] as const

/** « p. 42 → 78 » ou null si les pages ne sont pas connues. */
export function plagePages(debut: number | null, fin: number | null): string | null {
  if (debut !== null && fin !== null) return `p. ${debut} → ${fin}`
  if (fin !== null) return `jusqu’à la p. ${fin}`

  return null
}
