import { HOME } from '../../shared/lines.ts'

/** The strip of paper that goes through the boxes: what it says before the first call, and after each one. */
export type Slip = { text: string; lang: 'en' | 'hi' | 'ta'; as?: 'angry'; lit?: true }

const KING = HOME[0]!
const hi: Slip = { text: KING.line, lang: 'hi' }
const ta: Slip = { text: KING.tamil, lang: 'ta' }
const asks: Slip = { text: 'फिर राजा ने क्या किया?', lang: 'hi' }

export const SLIPS: Record<string, Slip[]> = {
  hear: [{ text: 'her recording', lang: 'en' }, hi, { ...hi, lit: true }],
  letters: [{ text: 'mera aam kahan gaya?', lang: 'en' }, hi],
  perform: [hi, hi, { ...hi, as: 'angry' }, { ...hi, as: 'angry', lit: true }],
  // What is carried back is only shown to her parent. The line that goes on is the Tamil one.
  carry: [hi, hi, ta, ta, ta, ta, ta, ta, { ...ta, as: 'angry' }, { ...ta, as: 'angry', lit: true }],
  ask: [{ text: 'her two boxes', lang: 'en' }, { text: 'her two boxes', lang: 'en' }, asks, asks, asks, asks, { ...asks, lit: true }],
  note: [{ text: 'um, on Tuesday, no, Wednesday', lang: 'en' }, { text: 'on Wednesday', lang: 'en' }, { text: 'புதன்கிழமை', lang: 'ta' }, { text: 'புதன்கிழமை: Wednesday', lang: 'ta' }, { text: 'புதன்கிழமை: Wednesday', lang: 'ta', lit: true }],
  paper: [{ text: 'a photo of the strips', lang: 'en' }, hi],
}
