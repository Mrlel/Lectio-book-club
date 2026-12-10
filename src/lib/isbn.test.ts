import { isbnValide, ressembleAUnIsbn } from './isbn'

describe('ISBN', () => {
  it('accepte les ISBN valides, avec ou sans tirets', () => {
    expect(isbnValide('978-2-07-036024-6')).toBe(true)
    expect(isbnValide('2070360245')).toBe(true)
    expect(isbnValide('080442957x')).toBe(true)
  })

  it('refuse une clé de contrôle fausse ou une saisie quelconque', () => {
    expect(isbnValide('9782070360245')).toBe(false)
    expect(isbnValide('1234')).toBe(false)
    expect(ressembleAUnIsbn('Une si longue lettre')).toBe(false)
    expect(ressembleAUnIsbn('978 2 07 036024 6')).toBe(true)
  })
})
