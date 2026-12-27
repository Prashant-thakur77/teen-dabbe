import { describe, expect, it } from 'vitest'
import { mostlyHers } from '../../shared/borrowed.ts'
import { CARRY, CARRY_BEFORE, CARRY_MARKS } from '../../shared/carried.ts'
import type { Lang } from '../../shared/types.ts'

const CHOCOLATE = 'अरे वाघोबा, मला पण थोडं चॉकलेट दे ना!'

describe('a translation that is mostly her own words', () => {
  it.each<[Lang, Lang, string, string]>([
    ['mr-IN', 'kn-IN', CHOCOLATE, 'ಅರೆ ವಾಘೋಬಾ, ಮಲಾ ಪೋಡ್ ಛೊಲಟೆಟ್ ದೇ ನಾ!'],
    ['mr-IN', 'bn-IN', CHOCOLATE, 'অরে বাঘোবা, মলা পণ থোড়ং চকলেট দে না!'],
    ['hi-IN', 'te-IN', 'आम तो राजा की टोपी में है।', 'ఆమ్ తో రాజా కీ టోపీ మే హై.'],
    ['hi-IN', 'en-IN', 'मेरी गाय कहाँ गई?', 'Meri gaay kahan gayi?'],
    ['en-IN', 'hi-IN', 'My cat ran away today', 'माई कैट रैन अवे टुडे'],
  ])('is seen, whole or garbled: %s to %s', (from, to, hers, his) => expect(mostlyHers(hers, his, from, to)).toBe(true))
  it.each<[Lang, Lang, string, string]>([
    ['mr-IN', 'kn-IN', CHOCOLATE, 'ಅಯ್ಯೋ ಹುಲಿರಾಯ, ನನಗೂ ಸ್ವಲ್ಪ ಚಾಕಲೇಟ್ ಕೊಡು!'],
    ['mr-IN', 'bn-IN', CHOCOLATE, 'ওরে বাঘ, আমাকেও একটু চকলেট দে না!'],
    // Languages of one family, words from English, a sound, a name and a cry.
    ['hi-IN', 'pa-IN', 'मेरी माँ आई', 'ਮੇਰੀ ਮਾਂ ਆਈ'], ['kn-IN', 'hi-IN', 'ಸ್ಕೂಲ್ ಬಸ್ ಲೇಟ್ ಆಯ್ತು', 'स्कूल बस लेट हो गई'], ['hi-IN', 'kn-IN', 'ढम ढम ढम! ढोल बजा', 'ಢಮ್ ಢಮ್ ಢಮ್! ಡೋಲು ಬಾರಿಸಿತು'], ['hi-IN', 'ta-IN', 'अरे, मिट्ठू!', 'அரே, மிட்டு!'],
  ])('is not seen in a real one: %s to %s, %s', (from, to, hers, his) => expect(mostlyHers(hers, his, from, to)).toBe(false))
  it('is never one that was marked as right in the four runs', () => {
    const right = [{ rows: CARRY.rows, marks: CARRY_MARKS }, ...CARRY_BEFORE].flatMap(({ rows, marks }) => rows.flatMap((r) => r.tried.filter((x) => x.line !== r.line && marks.find((m) => m.id === r.id)?.[x.by as 'mayura']).map((x) => ({ ...r, his: x.line }))))
    expect(right.length).toBeGreaterThan(200)
    expect(right.filter((r) => mostlyHers(r.line, r.his, r.from, r.to)).map((r) => r.his)).toEqual([])
  })
})
