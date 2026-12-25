import { HOME } from '../../shared/lines.ts'

const KING = HOME[0]!
export const LINE = KING.line
export const WORDS = LINE.replace('?', '').split(' ')

export type Stage = { id: string; name: string; line: string; lang: 'hi' | 'ta'; as: 'none' | 'angry' | 'gone' }
const hi = { line: LINE, lang: 'hi', as: 'none' } as const
/** What has become of her line by the time each part of the page is reached. */
export const STAGES: Stage[] = [
  { id: 'said', name: 'She said it', ...hi },
  { id: 'ears', name: 'Two ears agree', ...hi },
  { id: 'fit', name: 'Let through', ...hi },
  { id: 'king', name: 'Performed, every word there', ...hi, as: 'angry' },
  { id: 'across', name: 'Across in Tamil', line: KING.tamil, lang: 'ta', as: 'angry' },
  { id: 'locked', name: 'He hears it. The face stays locked', line: KING.tamil, lang: 'ta', as: 'none' },
  { id: 'gone', name: 'Wiped', line: KING.tamil, lang: 'ta', as: 'gone' },
]

/** Six helpers with names from her world. Each has one job, and some work with two models. */
export const HELPERS: { who: string; hi: string; means: string; job: string }[] = [
  { who: 'Kaan', hi: 'कान', means: 'the ear', job: 'Writes down what she said, twice. Listens to every performance and counts the words.' },
  { who: 'Natak', hi: 'नाटक', means: 'the play', job: 'Performs one line with one feeling. Reads the page to anybody who cannot.' },
  { who: 'Hunkara', hi: 'हुंकारा', means: 'the listener who says "hmm, and then?"', job: 'Asks one question when she is stuck. Never tells any of the story.' },
  { who: 'Dubhashi', hi: 'दुभाषी', means: 'the one with two languages', job: 'Carries her line into his language, the way people talk.' },
  { who: 'Pehredaar', hi: 'पहरेदार', means: 'the watchman', job: 'Says yes or no, and nothing else. Fit for a child? Did the translation add or lose something?' },
  { who: 'Munshi', hi: 'मुंशी', means: 'the letter writer', job: 'Turns "mera aam" into मेरा आम. Reads the line a grown-up wrote on the paper sheet.' },
]
