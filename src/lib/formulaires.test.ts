import { cheminRetourSur } from './formulaires'

describe('cheminRetourSur', () => {
  it('accepte un chemin interne', () => {
    expect(cheminRetourSur('/communautes/club?onglet=membres')).toBe(
      '/communautes/club?onglet=membres',
    )
  })

  it.each([
    ['absent', null],
    ['vide', ''],
    ['URL absolue', 'https://exemple.com/piege'],
    ['URL relative au protocole', '//exemple.com/piege'],
    ['barre oblique inverse', '/\\exemple.com'],
    ['javascript', 'javascript:alert(1)'],
  ])('refuse un retour %s (redirection ouverte)', (_cas, valeur) => {
    expect(cheminRetourSur(valeur)).toBe('/tableau-de-bord')
  })
})
