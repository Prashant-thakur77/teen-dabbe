import { LABELS, TRAYS, WORDS_HI, WORDS_TA } from './label.ts'
import { AND_THEN, FITTING, FOOT_ASKS, HOME, HOME_FOUR, NEUTRAL } from './lines.ts'
import { PLAY_LINES } from './play.ts'
import { BOARD, MANGO } from './voices.ts'

const story = [...HOME, HOME_FOUR]
const played = (...langs: string[]) => PLAY_LINES.filter((l) => langs.includes(l.lang)).map((l) => l.line)
const only = (texts: string[]) => [...new Set(texts)]

/** Everything the label typeface has to be able to print. Its files hold these texts and nothing else, so a new word means new files. */
export const PRINTED = {
  hi: only([...story.map((s) => s.line), ...NEUTRAL.map((n) => n.line), ...FITTING.map((n) => n.line), AND_THEN.line, FOOT_ASKS.guard.line, FOOT_ASKS.elephant.line, ...Object.values(LABELS).map((l) => l.hi), ...WORDS_HI, ...Object.values(TRAYS), ...BOARD.map((b) => b.line), ...MANGO.filter((m) => m.lang === 'mr-IN').map((m) => m.line), ...played('hi-IN', 'mr-IN')]),
  ta: only([FOOT_ASKS.nana.line, ...story.map((s) => s.tamil), ...Object.values(LABELS).map((l) => l.ta), ...WORDS_TA, ...played('ta-IN')]),
  ask: MANGO.filter((m) => !['hi-IN', 'en-IN', 'ta-IN', 'mr-IN'].includes(m.lang)).map((m) => m.line).concat(played('bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'od-IN', 'pa-IN', 'te-IN')),
}
