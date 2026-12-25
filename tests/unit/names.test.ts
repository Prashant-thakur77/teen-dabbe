import { describe, expect, it } from 'vitest'
import { bothNames, cleanName, namesIn, nameTag } from '../../shared/names.ts'

describe('the names in a link', () => {
  it.each([
    [{ from: 'Mithi', to: 'Nani' }],
    [{ from: 'मिठी', to: 'நானா' }],
    [{ from: '', to: 'Dadu' }],
    [{ from: 'ଓଡ଼ିଆ ଅଜା', to: '' }],
  ])('come out as they went in: %j', (names) => {
    const tag = nameTag(names)
    expect(tag).toMatch(/^#n=[\w-]+$/)
    expect(namesIn(tag)).toEqual(names)
  })

  it('leave no mark when nobody typed one', () => {
    expect(nameTag(undefined)).toBe('')
    expect(nameTag({ from: ' ', to: '' })).toBe('')
  })

  it('are nothing when the link was cut or made up', () => {
    for (const hash of ['', '#', '#n=', '#n=%%%', '#n=WyJNaXRo', '#pass=abc', `#n=${btoa('{"a":1}').replace(/=/g, '')}`, `#n=${btoa('[1,2]').replace(/=/g, '')}`]) {
      expect(namesIn(hash), hash).toBeUndefined()
    }
  })

  it('stay one short line that cannot turn the page around', () => {
    expect(cleanName('Mi\nthi\u202e')).toBe('Mi thi ')
    expect([...cleanName('மி'.repeat(40))]).toHaveLength(24)
    const long = namesIn(nameTag({ from: 'ಅ'.repeat(200), to: 'x'.repeat(200) }))!
    expect([long.from.length, long.to.length]).toEqual([24, 24])
  })

  it('stand alone when there is only one', () => {
    expect(bothNames({ from: 'Mithi', to: 'Nani' })).toBe('Mithi → Nani')
    expect(bothNames({ from: '', to: 'Nani' })).toBe('Nani')
  })
})
