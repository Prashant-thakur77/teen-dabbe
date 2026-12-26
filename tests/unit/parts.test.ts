import { describe, expect, it } from 'vitest'
import { partsOf } from '../../shared/line.ts'
import { joinMp3 } from '../../shared/mp3.ts'

describe('partsOf', () => {
  it('parts a line at the end of each sentence', () => expect(partsOf('राजा जंगल में गया। वहाँ एक शेर मिला।')).toEqual(['राजा जंगल में गया।', 'वहाँ एक शेर मिला।']))
  it('leaves one sentence whole', () => expect(partsOf('राजा आ गया।')).toEqual(['राजा आ गया।']))
  it('keeps a short cry with the sentence after it, and a short end with the one before', () => {
    expect(partsOf('Oh no! My shoe fell into the river. Bye!')).toEqual(['Oh no! My shoe fell into the river. Bye!'])
    expect(partsOf('अरे! आम!')).toEqual(['अरे! आम!'])
    expect(partsOf('आओ! आओ! मेरे घर चलो। वहाँ एक बिल्ली है।')).toEqual(['आओ! आओ! मेरे घर चलो।', 'वहाँ एक बिल्ली है।'])
  })
  it('loses nothing', () => {
    const line = 'Oh no! My shoe fell into the river. A fish is wearing it now. Bye!'
    expect(partsOf(line).join(' ')).toBe(line)
  })
})

describe('joinMp3', () => {
  const clip = (...rest: number[]) => new Uint8Array([0xff, 0xf3, 0xc4, 0xc4, ...rest])
  it('lays clips end to end', () => expect(joinMp3([clip(1, 2), clip(3)])).toEqual(new Uint8Array([...clip(1, 2), ...clip(3)])))
  it('refuses a clip with a header of its own, another rate, another kind, or none at all', () => {
    expect(joinMp3([clip(), new Uint8Array([0x49, 0x44, 0x33, 4])])).toBeNull()
    expect(joinMp3([clip(), clip(...new TextEncoder().encode('Xing'))])).toBeNull()
    expect(joinMp3([clip(), new Uint8Array([0xff, 0xf3, 0x84, 0xc4])])).toBeNull()
    expect(joinMp3([clip(), new Uint8Array([0xff, 0xfb, 0xc4, 0xc4])])).toBeNull()
    expect(joinMp3([])).toBeNull()
  })
})
