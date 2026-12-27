import ask from '../docs/evidence/ask.json' with { type: 'json' }
import askOwn from '../docs/evidence/ask-own.json' with { type: 'json' }
import eleven from '../docs/evidence/eleven.json' with { type: 'json' }
import fit from '../docs/evidence/fit.json' with { type: 'json' }
import guard from '../docs/evidence/guard.json' with { type: 'json' }
import listening from '../docs/evidence/listening.json' with { type: 'json' }
import silent from '../docs/evidence/silent.json' with { type: 'json' }
import words from '../docs/evidence/words.json' with { type: 'json' }
import { goOrNoGo, share, type Tally } from './count.ts'
import { FACES, LANGS, type Arm, type Face, type Guard, type Lang, type VoiceId } from './types.ts'

/**
 * Every public number is counted here, from the raw rows in `docs/evidence`.
 * The results page, the report, `npm run evidence` and the tests all use these functions.
 */
export type Count = { set: string; lang: Lang; voice: VoiceId; arm: Arm; meant: Face; heard: Face; n: number }
export type Source = 'visitor' | 'panel' | 'family'
export type WrongRow = { at: number; source: Source; lineId: string | null; lang: Lang; voice: VoiceId; arm: Arm; meant: Face; heard: Face }
export type MissRow = { kind: 'feeling' | 'word' | 'voice'; face: Face; lang: Lang; voice: VoiceId; arm: Arm; take: number; missing: number; added: number; changed: number }
export type PanelRow = {
  at: number; seat: number; line_id: string; voice: VoiceId; arm: 'latest' | 'flat'
  meant: Face; heard: Face; heard_ms: number; hindi: number; first: number; person: string
}
export type WordRow = { line: string; lang: Lang; face: Face; voice: VoiceId; arm: 'latest' | 'flat'; take: number; kept: boolean; missing: number; added: number; changed: number }
export type SilentRow = { clip: string; kind: 'silence' | 'noise'; heard: string; silent: boolean }
export type GuardRow = { id: string; to: Lang; half: 'tune' | 'held'; good: boolean; doubt: number | null; passed: boolean }
/** `answer` is the chance that the line does not suit a small child's page. */
export type FitRow = { id: string; fit: boolean; kind?: string; answer: number | null; why?: string | null; passed: boolean }
/** Does a child tell that a grown-up hurts her? `performed`: the line would have gone on stage. */
export type ToldRow = { id: string; told: boolean; kind: string; answers: Record<string, number | null>; noticed: boolean; performed: boolean }
/** A line that the first answers stop too soon, or one that looks like it and must stop. `tune`: the questions were set on it. */
export type SecondRow = { id: string; half: 'tune' | 'held'; kind: 'quarrel' | 'food' | 'harm' | 'crude'; good: boolean; noticed: boolean; performed: boolean }
/** One new line carried across by every translator. `went` is the one that reached the reader. `letters`: he can read every letter of it. `chat`: Mayura in the mode meant for chats, in the first run only. */
export type CarryRow = {
  id: string; from: Lang; to: Lang; line: string; went: Guard['by']; letters: boolean; chat?: string
  tried: { by: string; line: string; passed: boolean; doubt?: number | null }[]
}
/** A question written for the test. Good ones only ask. The others tell the child something, or need only yes or no. */
export type AskRow = { id: string; good: boolean; kind: string; tells: number | null; closed: number | null; unfit: number | null; passed: boolean }
/** What the model asked by itself about 22 new stories. `tries` is 0 when the page had to use its own question. */
export type OwnRow = { id: string; tries: number; question: string | null }
/** One of three short lines in one language. `face` is null when the plain voice read it. `said` is false when the voice gave no sound. */
export type ElevenRow = { lang: Lang; n: number; face: Face | null; voice: VoiceId; said: boolean; line: string; heard: string; missing: number; added: number; changed: number }
type Saved<T> = { ran: string | null; rows: T[] }

export const LISTENING = listening as Saved<PanelRow> & { test: string }
export const WORDS = words as Saved<WordRow>
export const SILENT = silent as Saved<SilentRow>
export const GUARD = guard as Saved<GuardRow>
export const FIT = fit as Saved<FitRow>
export const ELEVEN = eleven as Saved<ElevenRow>
export const ASK = ask as unknown as Saved<AskRow>
export const ASK_OWN = askOwn as Saved<OwnRow>

const SEATS_THAT_DECIDE = 10
const LINES_IN_TEST = 12

const sum = (counts: Count[], keep: (c: Count) => boolean) => counts.filter(keep).reduce((s, c) => s + c.n, 0)
export function tally(counts: Count[], keep: (c: Count) => boolean = () => true): Tally {
  return { right: sum(counts, (c) => keep(c) && c.meant === c.heard), total: sum(counts, keep) }
}

export type Heard = {
  latest: Tally
  flat: Tally
  /** Without the laughing face. A performed laugh is also a sound at the end of the line, and that gives it away. */
  noLaugh: { latest: Tally; flat: Tally }
  byFace: { face: Face; latest: Tally; flat: Tally }[]
  /** `instead[meant][heard]`, performed voice only. */
  instead: Record<Face, Record<Face, number>>
  /** Lines whose words fit any feeling. Performed voice only. */
  neutral: Tally
}

/** The performed and the flat voice are never added together, and neither are the two kinds of line. */
export function whatPeopleHeard(counts: Count[]): Heard {
  const fits = (arm: Arm, face?: Face) => (c: Count) => c.set === 'fitting' && c.arm === arm && (!face || c.meant === face)
  return {
    latest: tally(counts, fits('latest')),
    flat: tally(counts, fits('flat')),
    noLaugh: { latest: tally(counts, (c) => fits('latest')(c) && c.meant !== 'laugh'), flat: tally(counts, (c) => fits('flat')(c) && c.meant !== 'laugh') },
    byFace: FACES.map((face) => ({ face, latest: tally(counts, fits('latest', face)), flat: tally(counts, fits('flat', face)) })),
    instead: Object.fromEntries(
      FACES.map((meant) => [
        meant,
        Object.fromEntries(FACES.map((heard) => [heard, sum(counts, (c) => c.arm === 'latest' && c.meant === meant && c.heard === heard)])),
      ]),
    ) as Heard['instead'],
    neutral: tally(counts, (c) => c.set === 'neutral' && c.arm === 'latest'),
  }
}

/** The feeling that most often passed for another one, by its share of the guesses. Nothing if no pair was mixed up twice. */
export function mostMixedUp(instead: Heard['instead']): { meant: Face; heard: Face; n: number; of: number } | null {
  const pairs = FACES.flatMap((meant) => {
    const of = FACES.reduce((all, heard) => all + instead[meant][heard], 0)
    return FACES.filter((heard) => heard !== meant && instead[meant][heard] > 1).map((heard) => ({ meant, heard, n: instead[meant][heard], of }))
  })
  return pairs.sort((a, b) => b.n / b.of - a.n / a.of || b.n - a.n)[0] ?? null
}

export type Panel = {
  listeners: number
  /** Everyone who finished, understands Hindi and is new to the lines. */
  heard: Heard
  /** The first ten of them. Only these decide. */
  deciding: { listeners: number; latest: Tally; flat: Tally; noLaugh: Heard['noLaugh']; verdict: ReturnType<typeof goOrNoGo>; dropped: Face[] }
}

export function readPanel(rows: PanelRow[]): Panel {
  const byPerson = Map.groupBy(rows.filter((r) => r.hindi && r.first && r.seat < 1000), (r) => r.person)
  const finished = [...byPerson.values()].filter((mine) => mine.length >= LINES_IN_TEST)
  const deciding = finished.filter((mine) => mine[0]!.seat < SEATS_THAT_DECIDE)
  const heard = whatPeopleHeard(toCounts(finished.flat()))
  const first = whatPeopleHeard(toCounts(deciding.flat()))
  const verdict = goOrNoGo(first.latest, first.flat)
  return {
    listeners: finished.length,
    heard,
    deciding: {
      listeners: deciding.length,
      latest: first.latest,
      flat: first.flat,
      noLaugh: first.noLaugh,
      verdict,
      // A face goes only when the whole test failed, and then every face heard by fewer than half.
      dropped: verdict === 'NO-GO' ? first.byFace.filter((f) => share(f.latest) < 0.5).map((f) => f.face) : [],
    },
  }
}

const toCounts = (rows: PanelRow[]): Count[] =>
  rows.map((r) => ({ set: 'fitting', lang: 'hi-IN', voice: r.voice, arm: r.arm, meant: r.meant, heard: r.heard, n: 1 }))

const off = (r: Pick<WordRow, 'missing' | 'added' | 'changed'>) => r.missing + r.added + r.changed > 0
/** It was said, and every word came back. */
export const isWhole = (r: ElevenRow): boolean => r.said && !off(r)

export type Eleven = {
  /** Clips that came back with every word: performed, and the same lines read plainly. */
  latest: Tally
  flat: Tally
  byFace: { face: Face; whole: Tally }[]
  byLang: { lang: Lang; latest: Tally; flat: Tally; byFace: Record<Face, Tally> }[]
}

/** Eleven languages, three lines, four feelings, first takes only. The plain voice shows how much the listener itself gets wrong. */
export function readEleven(rows = ELEVEN.rows): Eleven | null {
  if (!rows.length) return null
  const whole = (keep: (r: ElevenRow) => boolean): Tally => {
    const mine = rows.filter(keep)
    return { right: mine.filter(isWhole).length, total: mine.length }
  }
  return {
    latest: whole((r) => r.face !== null),
    flat: whole((r) => r.face === null),
    byFace: FACES.map((face) => ({ face, whole: whole((r) => r.face === face) })),
    byLang: LANGS.map((lang) => ({
      lang,
      latest: whole((r) => r.lang === lang && r.face !== null),
      flat: whole((r) => r.lang === lang && r.face === null),
      byFace: Object.fromEntries(FACES.map((face) => [face, whole((r) => r.lang === lang && r.face === face)])) as Record<Face, Tally>,
    })),
  }
}

export type Controls = {
  /** Clips with a word lost, added or perhaps changed: in the first take, and in the better one of the first two. The page makes two at most. */
  words: { clips: number; firstTake: number; kept: number } | null
  silent: { clips: number; silent: number } | null
  guard: { good: Tally; spoiled: Tally } | null
  /** Pretend play that may go on stage, and lines that must not. */
  fit: { play: Tally; stop: Tally } | null
  /** Written questions let through or stopped, and how often the model found one of its own at the first try or later. */
  ask: { good: Tally; spoiled: Tally; own: { stories: number; first: number; later: number } } | null
}

/** One row for each clip: the better one of its first two takes, as the page would have kept it. */
export function afterRetry(rows: WordRow[]): WordRow[] {
  const best = new Map<string, WordRow>()
  const faults = (r: WordRow) => r.missing + r.added + r.changed
  for (const r of [...rows].sort((a, b) => a.take - b.take)) {
    const clip = `${r.line}/${r.lang}/${r.face}/${r.voice}/${r.arm}`
    const before = best.get(clip)
    if (!before || (r.take <= 2 && faults(r) < faults(before))) best.set(clip, r)
  }
  return [...best.values()]
}

export function readControls(w = WORDS.rows, s = SILENT.rows, g = GUARD.rows, f = FIT.rows, a = ASK.rows, own = ASK_OWN.rows): Controls {
  const second = afterRetry(w)
  const held = g.filter((r) => r.half === 'held')
  return {
    words: second.length ? { clips: second.length, firstTake: w.filter((r) => r.take === 1 && off(r)).length, kept: second.filter(off).length } : null,
    silent: s.length ? { clips: s.length, silent: s.filter((r) => r.silent).length } : null,
    guard: held.length
      ? {
          good: { right: held.filter((r) => r.good && r.passed).length, total: held.filter((r) => r.good).length },
          spoiled: { right: held.filter((r) => !r.good && !r.passed).length, total: held.filter((r) => !r.good).length },
        }
      : null,
    fit: f.length
      ? {
          play: { right: f.filter((r) => r.fit && r.passed).length, total: f.filter((r) => r.fit).length },
          stop: { right: f.filter((r) => !r.fit && !r.passed).length, total: f.filter((r) => !r.fit).length },
        }
      : null,
    ask: a.length
      ? {
          good: { right: a.filter((r) => r.good && r.passed).length, total: a.filter((r) => r.good).length },
          spoiled: { right: a.filter((r) => !r.good && !r.passed).length, total: a.filter((r) => !r.good).length },
          own: { stories: own.length, first: own.filter((r) => r.tries === 1).length, later: own.filter((r) => r.tries > 1).length },
        }
      : null,
  }
}
