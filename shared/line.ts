import { asks } from './asks.ts'
import { LIMITS, type Face, type Lang } from './types.ts'

const DANDA: ReadonlySet<Lang> = new Set<Lang>(['hi-IN', 'mr-IN', 'bn-IN', 'od-IN', 'pa-IN'])
const END = /[.!?…।॥]["'”’)]*$/u
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{1F3FB}-\u{1F3FF}]/gu

/**
 * Makes a line safe to perform. Anything in angle or square brackets goes, because the voice
 * would treat it as a stage direction or read it aloud.
 */
export function cleanLine(raw: string, lang: Lang): { line: string; cut: boolean } {
  let line = raw
    .normalize('NFC')
    .replace(/<[^>]*>?/g, ' ')
    .replace(/\[[^\]]*\]?/g, ' ')
    .replace(/[<>[\]{}*_#`~|\\]/g, ' ')
    .replace(EMOJI, ' ')
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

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

/** Text for Sarvam's latest TTS model. A feeling fades after one sentence, so each gets its own. */
export function withFeeling(line: string, face: Face): string {
  const sentences = line.match(/[^.!?…।॥]+[.!?…।॥]*["'”’)]*/gu)?.map((s) => s.trim()).filter(Boolean) ?? [line]
  const directed = sentences.map((s) => FEELING[face] + s).join(' ')
  return face === 'laugh' ? `${directed} [LAUGH]` : directed
}
