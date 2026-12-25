import { describe, expect, it } from 'vitest'
import { bothNames, cleanName, linkTag, namesIn, readsInLink } from '../../shared/names.ts'

describe('the names in a link', () => {
  it.each([
    [{ from: 'Mithi', to: 'Nani' }],
    [{ from: 'मिठी', to: 'நானா' }],
    [{ from: '', to: 'Dadu' }],
    [{ from: 'ଓଡ଼ିଆ ଅଜା', to: '' }],
  ])('come out as they went in: %j', (names) => {
    const tag = linkTag('ta-IN', names)
    expect(tag).toMatch(/^#l=ta-IN&n=[\w-]+$/)
    expect(namesIn(tag)).toEqual(names)
  })

  it('stand next to the language of the reader, which works alone too', () => {
    expect(readsInLink(linkTag('ta-IN', { from: 'मीठी', to: 'நானா' }))).toBe('ta-IN')
    expect(readsInLink('#l=od-IN')).toBe('od-IN')
    for (const made of ['', '#l=xx-IN', '#l=', '#n=abc']) expect(readsInLink(made)).toBeUndefined()
  })

  it('leave no mark when nobody typed one', () => {
    expect(linkTag('od-IN', undefined)).toBe('#l=od-IN')
    expect(linkTag('od-IN', { from: ' ', to: '' })).toBe('#l=od-IN')
  })

  it('are nothing when the link was cut or made up', () => {
    for (const hash of ['', '#', '#n=', '#n=%%%', '#n=WyJNaXRo', '#pass=abc', `#n=${btoa('{"a":1}').replace(/=/g, '')}`, `#n=${btoa('[1,2]').replace(/=/g, '')}`]) {
      expect(namesIn(hash), hash).toBeUndefined()
    }
  })

  it('stay one short line that cannot turn the page around', () => {
    expect(cleanName('Mi\nthi\u202e')).toBe('Mi thi ')
    expect([...cleanName('மி'.repeat(40))]).toHaveLength(24)
    const long = namesIn(linkTag('kn-IN', { from: 'ಅ'.repeat(200), to: 'x'.repeat(200) }))!
    expect([long.from.length, long.to.length]).toEqual([24, 24])
  })

  it('stand alone when there is only one', () => {
    expect(bothNames({ from: 'Mithi', to: 'Nani' })).toBe('Mithi → Nani')
    expect(bothNames({ from: '', to: 'Nani' })).toBe('Nani')
  })
})
