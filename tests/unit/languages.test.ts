import { describe, expect, it } from 'vitest'
import { oneScript } from '../../shared/languages.ts'

describe('one stray letter in a word', () => {
  it('becomes the same sound in the letters of the reader', () => {
    expect(oneScript('ତାକୁ ঠଣ୍ଡା ହୋଇଛି।', 'od-IN')).toBe('ତାକୁ ଠଣ୍ଡା ହୋଇଛି।')
    expect(oneScript('दাদু, उसने', 'hi-IN')).toBe('दादु, उसने')
    expect(oneScript('ਅੱਜ मਿਠੀ', 'pa-IN')).toBe('ਅੱਜ ਮਿਠੀ')
  })
  it('leaves right words, whole words in other letters, English and full stops alone', () => {
    for (const [line, to] of [['ਅੱਜ ਮਿਠੀ।', 'pa-IN'], ['राजा போன் பண்ணுங்க.', 'ta-IN'], ['Mithi ने बनाया।', 'hi-IN'], ['मिठी', 'mr-IN'], ['Hi राजा', 'en-IN']] as const) expect(oneScript(line, to)).toBe(line)
  })
  it('makes up no letter that a language does not have', () => {
    expect(oneScript('அப்पா', 'ta-IN')).toBe('அப்பா')
    expect(oneScript('அப்भா', 'ta-IN')).toBe('அப்भா')
  })
})
