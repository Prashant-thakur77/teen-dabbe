import type { Beat, Face, WordCheck } from './types.ts'

/** First code point of each Indic block that runs parallel to Devanagari. */
const BLOCKS = [0x0980, 0x0a00, 0x0a80, 0x0b00, 0x0b80, 0x0c00, 0x0c80, 0x0d00]
const NUKTA = /[\u093C\u09BC\u0A3C\u0ABC\u0B3C]/g

/** Same word, different spelling habits: these differences are not mistakes. */
function normalise(word: string): string {
  return word
    .normalize('NFC')
    .toLowerCase()
    .replace(NUKTA, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u0901/g, '\u0902')
    .replace(/\u0981/g, '\u0982')
    .replace(/\u0A70/g, '\u0A02')
    .replace(/\u0A81/g, '\u0A82')
    .replace(/\u0B01/g, '\u0B02')
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')
}

/** Splits a text into comparable words. Notes in brackets, such as "(laughs)", are not words. */
export function toWords(text: string): string[] {
  return text
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .split(/[\s\-–—,.!?;:।॥|/]+/u)
    .map(normalise)
    .filter(Boolean)
}

function distance(a: string[], b: string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]!
}

/** One letter in three may differ. Short words must also start with the same letter. */
export function sameWord(a: string, b: string, strict = false): boolean {
  if (a === b) return true
  if (strict) return false
  const x = [...a]
  const y = [...b]
  const longer = Math.max(x.length, y.length)
  if (longer < 3) return false
  if (longer <= 4 && x[0] !== y[0]) return false
  return distance(x, y) <= Math.floor(longer / 3)
}

/** "मुझसे" against "मुझ से". Nearly exact, or a short word could hide inside a longer one. */
function sameWhenJoined(whole: string, first: string, second: string, strict: boolean): boolean {
  const x = [...whole]
  const y = [...(first + second)]
  if (Math.abs(x.length - y.length) > 1) return false
  return distance(x, y) <= (strict ? 0 : 1)
}

/** Letters of any Indic script moved onto Devanagari, so one rule covers all. */
function toDevanagari(word: string): string {
  return [...word]
    .map((ch) => {
      const cp = ch.codePointAt(0)!
      const block = BLOCKS.find((b) => cp >= b && cp < b + 0x80)
      return block === undefined ? ch : String.fromCodePoint(cp - block + 0x0900)
    })
    .join('')
}

export function isLaughter(word: string): boolean {
  const w = toDevanagari(word)
  return /^हा$|^(?:ह[ािीेैोौंँः]*){2,}$|^अ?हा+(?:हा+)*$/u.test(w) || /^(?:b?w?a?h+[aeio]+h*){1,}$/.test(w)
}

type Op = { said?: string[]; heard?: string[] }

/** Lines up two word lists with the fewest unmatched words. One word may match two joined ones. */
function align(said: string[], heard: string[], strict: boolean): Op[] {
  const n = said.length
  const m = heard.length
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity))
  const back: string[][] = Array.from({ length: n + 1 }, () => new Array<string>(m + 1).fill(''))
  cost[0]![0] = 0
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const tryStep = (pi: number, pj: number, add: number, name: string) => {
        if (pi < 0 || pj < 0) return
        const c = cost[pi]![pj]! + add
        if (c < cost[i]![j]!) {
          cost[i]![j] = c
          back[i]![j] = name
        }
      }
      if (i > 0 && j > 0 && sameWord(said[i - 1]!, heard[j - 1]!, strict)) tryStep(i - 1, j - 1, 0, 'same')
      if (i > 0 && j > 1 && sameWhenJoined(said[i - 1]!, heard[j - 2]!, heard[j - 1]!, strict)) tryStep(i - 1, j - 2, 0, 'split')
      if (i > 1 && j > 0 && sameWhenJoined(heard[j - 1]!, said[i - 2]!, said[i - 1]!, strict)) tryStep(i - 2, j - 1, 0, 'join')
      if (i > 0) tryStep(i - 1, j, 1, 'missing')
      if (j > 0) tryStep(i, j - 1, 1, 'added')
    }
  }
  const ops: Op[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    switch (back[i]![j]) {
      case 'same': ops.push({ said: [said[--i]!], heard: [heard[--j]!] }); break
      case 'split': ops.push({ said: [said[--i]!], heard: [heard[j - 2]!, heard[j - 1]!] }); j -= 2; break
      case 'join': ops.push({ said: [said[i - 2]!, said[i - 1]!], heard: [heard[--j]!] }); i -= 2; break
      case 'missing': ops.push({ said: [said[--i]!] }); break
      default: ops.push({ heard: [heard[--j]!] })
    }
  }
  return ops.reverse()
}

/** Compares what she said with what was heard in the finished clip. */
export function compareWords(said: string, heard: string, face?: Face, strict = false): WordCheck {
  const missing: string[] = []
  const added: string[] = []
  let laughSounds = 0
  for (const op of align(toWords(said), toWords(heard), strict)) {
    if (op.said && op.heard) continue
    if (op.said) missing.push(...op.said)
    for (const w of op.heard ?? []) {
      if (face === 'laugh' && isLaughter(w)) laughSounds++
      else added.push(w)
    }
  }
  return { said, heard, missing, added, clean: missing.length === 0 && added.length === 0, laughSounds }
}

/** Share of words two transcripts have in common, from 0 to 1. */
export function agreement(a: string, b: string): number {
  const x = toWords(a)
  const y = toWords(b)
  const longest = Math.max(x.length, y.length)
  if (longest === 0) return 0
  const matched = align(x, y, false).filter((op) => op.said && op.heard)
  const covered = Math.max(
    matched.reduce((s, op) => s + op.said!.length, 0),
    matched.reduce((s, op) => s + op.heard!.length, 0),
  )
  return Math.min(1, covered / longest)
}

/** A line as it is written on the page, word by word. */
export const written = (line: string): string[] => line.split(/\s+/).filter(Boolean)

/** One word the ear heard and when. */
export type Timed = { text: string; start: number | null; end: number | null }

/**
 * Finds the moment each written word is spoken, for lighting it up. A word the ear did not hear gets no time.
 * Nothing is guessed: without a single usable time there are no beats at all.
 */
export function beatsOf(line: string, timed: Timed[]): Beat[] | undefined {
  const parts = <T>(list: T[], text: (x: T) => string) => list.flatMap((x, i) => toWords(text(x)).map((word) => ({ word, i })))
  const said = parts(written(line), (w) => w)
  const heard = parts(timed, (w) => w.text)
  const beats: Beat[] = written(line).map(() => null)
  let s = 0
  let h = 0
  let last = 0
  for (const op of align(said.map((x) => x.word), heard.map((x) => x.word), false)) {
    const mine = said.slice(s, (s += op.said?.length ?? 0))
    const theirs = heard.slice(h, (h += op.heard?.length ?? 0)).map((x) => timed[x.i]!)
    const from = theirs[0]?.start
    const to = theirs.at(-1)?.end
    // Times must rise, or the light would jump back.
    if (typeof from !== 'number' || typeof to !== 'number' || !(from >= last && to >= from)) continue
    for (const { i } of mine) beats[i] = [beats[i]?.[0] ?? from, to]
    if (mine.length) last = from
  }
  return beats.some(Boolean) ? beats : undefined
}
