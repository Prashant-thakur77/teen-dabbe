import { armFor, FITTING, NEUTRAL } from '../shared/lines.ts'
import type { Face, VoiceId } from '../shared/types.ts'
import clips from './clips.json' with { type: 'json' }

/** What the server knows about each stored clip. The browser only ever sees the file name. */
export type SampleClip = { line: string; set: 'fitting' | 'neutral'; face: Face; voice: VoiceId; arm: 'latest' | 'flat'; file: string; standin: boolean }
export const CLIPS = clips as SampleClip[]

export type Round = { id: string; clip: SampleClip; until: number; seat?: number; panel?: string }

const LINES = new Map([...FITTING, ...NEUTRAL].map((l) => [l.id, l]))
export const lineOf = (c: SampleClip) => LINES.get(c.line)!

/** Drawings that say nothing about the feeling. */
export const figureFor = (voice: VoiceId): string => ({ raja: 'king', billi: 'cat', dost: 'elephant', daadi: 'king' })[voice]

/**
 * Picks the next clip for a visitor: a line not heard yet, and for a line that exists both ways,
 * the way that has been played less often is a little more likely.
 */
export function deal(
  seen: ReadonlySet<string>,
  plays: { lineId: string; arm: string; n: number }[],
  random: () => number,
  clips: SampleClip[] = CLIPS,
): SampleClip | null {
  // The three words on the home page show their faces there, so they are not a fair question here.
  const lines = [...new Set(clips.map((c) => c.line))].filter((id) => id !== 'n1' && !seen.has(id))
  if (lines.length === 0) return null
  const line = lines[Math.floor(random() * lines.length)]!
  const choices = clips.filter((c) => c.line === line)
  if (choices[0]!.set === 'neutral') return choices[Math.floor(random() * choices.length)]!
  const played = (arm: string) => plays.find((p) => p.lineId === line && p.arm === arm)?.n ?? 0
  const lead = played('latest') - played('flat')
  const chance = lead > 0 ? 0.4 : lead < 0 ? 0.6 : 0.5
  const arm = random() < chance ? 'latest' : 'flat'
  return choices.find((c) => c.arm === arm) ?? null
}

/** The twelve clips of one seat in the listening test, shuffled. */
export function panelClips(seat: number, random: () => number, clips: SampleClip[] = CLIPS): SampleClip[] {
  const list = FITTING.map((l) => clips.find((c) => c.line === l.id && c.arm === armFor(seat, l))).filter((c) => !!c)
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j]!, list[i]!]
  }
  return list
}
