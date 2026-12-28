import { asks } from './asks.ts'
import { rangesInWords } from './ranges.ts'
import { LIMITS, type Face, type Lang } from './types.ts'

const DANDA: ReadonlySet<Lang> = new Set<Lang>(['hi-IN', 'mr-IN', 'bn-IN', 'od-IN', 'pa-IN'])
const END = /[.!?…।॥]["'”’)]*$/u
/** What is left of a family, a flag or a keycap once its pictures are gone. */
const CRUMBS = /[\u{1F1E6}-\u{1F1FF}\u{20E3}\u{E0020}-\u{E007F}]|(?<![\p{L}\p{M}])\u200D|\u200D(?![\p{L}\p{M}])/gu
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{1F3FB}-\u{1F3FF}]/gu

/**
 * Makes a line safe to perform. A stage direction such as "<shout>" or "[CRY]" goes, because the voice would act on it.
 * Any other bracket or sign goes alone: the words beside it are hers, so they are spoken and counted.
 */
export function cleanLine(raw: string, lang: Lang): { line: string; cut: boolean } {
  let line = raw
    .normalize('NFC')
    // Many keyboards have "|" and no danda.
    .replace(/\s*\|+/g, (bar, at) => (DANDA.has(lang) && /[\p{L}\p{N}]/u.test(raw.slice(0, at)) ? '।' : ' '.repeat(bar.length)))
    .replace(/<+3+/g, ' ')
    .replace(/<\/?[a-z][^<>]*>/gi, ' ')
    .replace(/\[\s*[A-Z][A-Z_ ]*\]/g, ' ')
    .replace(/[<>[\](){}*_#`~|\\]/g, ' ')
    .replace(EMOJI, ' ')
    .replace(CRUMBS, '')
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  line = rangesInWords(line, lang)

  let cut = false
  const letters = [...line]
  if (letters.length > LIMITS.line) {
    cut = true
    const head = letters.slice(0, LIMITS.line).join('')
    const lastSpace = head.lastIndexOf(' ')
    line = (lastSpace > LIMITS.line / 2 ? head.slice(0, lastSpace) : head).trim()
  }
  if (!/[\p{L}\p{N}]/u.test(line)) return { line: '', cut }
  if (!END.test(line)) line += asks(line, lang) ? '?' : DANDA.has(lang) ? '।' : '.'
  return { line, cut }
}

const FEELING: Record<Face, string> = {
  angry: '<angry>',
  sad: '<sad>',
  whisper: '<whisper>',
  // There is no laughing emotion, only a happy one and a laugh sound.
  laugh: '<happy>',
}

export const sentencesOf = (line: string): string[] => line.match(/(?:[^.!?…।॥]|(?<=\p{N})\.(?=\p{N}))+[.!?…।॥]*["'”’)]*/gu)?.map((s) => s.trim()).filter(Boolean) ?? [line]

const SHORT = 3
const MOST = 4
const wordsIn = (s: string) => s.split(/\s+/).length

/** The parts of a line that are spoken one at a time. A cry of one or two words stays with its neighbour. */
export function partsOf(line: string): string[] {
  const parts = sentencesOf(line).reduce<string[]>((all, s) => {
    const last = all.at(-1)
    return last && wordsIn(last) < SHORT ? [...all.slice(0, -1), `${last} ${s}`] : [...all, s]
  }, [])
  const end = parts.at(-1)!
  const all = parts.length > 1 && wordsIn(end) < SHORT ? [...parts.slice(0, -2), `${parts.at(-2)} ${end}`] : parts
  // Many tiny sentences share a few requests.
  const each = Math.ceil(all.length / MOST)
  return Array.from({ length: Math.ceil(all.length / each) }, (_, i) => all.slice(i * each, (i + 1) * each).join(' '))
}

/** Text for Sarvam's latest TTS model, with the feeling asked for in each sentence. Asking again did no measurable good or harm: docs/EVAL.md, part 4. */
export function withFeeling(line: string, face: Face): string {
  const directed = sentencesOf(line).map((s) => FEELING[face] + s).join(' ')
  return face === 'laugh' ? `${directed} [LAUGH]` : directed
}
