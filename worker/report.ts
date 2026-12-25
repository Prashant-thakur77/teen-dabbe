import { LISTENING, WORDS, type MissRow, type WrongRow } from '../shared/evidence.ts'
import { FITTING, NEUTRAL } from '../shared/lines.ts'
import type { Arm, Face, Lang, VoiceId } from '../shared/types.ts'

/** One performance that did not land. A line is given only when it is one of our own sample lines. */
export type ReportRow = {
  when: string
  kind: 'feeling' | 'word' | 'voice'
  source: 'panel' | 'visitor' | 'family' | 'maker' | 'samples'
  lang: Lang
  voice: VoiceId
  engine: string
  face_meant: Face
  face_heard: Face | null
  take: number | null
  words_missing: number | null
  words_added: number | null
  words_changed: number | null
  line: string | null
}

const ENGINE: Record<Arm, string> = {
  latest: "Sarvam's latest TTS model",
  flat: 'bulbul:v4-flash',
  'plain-mood': 'bulbul:v4-flash with speed, pitch and loudness',
}
const SAMPLES = new Map([...FITTING, ...NEUTRAL].map((l) => [l.id, l.line]))
const day = (at: number | string) => new Date(at).toISOString().slice(0, 10)
const nothing = { face_heard: null, take: null, words_missing: null, words_added: null, words_changed: null, line: null }

export function reportRows(wrong: WrongRow[], misses: (MissRow & { at: number })[], panel = LISTENING, words = WORDS): ReportRow[] {
  return [
    ...panel.rows
      .filter((r) => r.meant !== r.heard)
      .map((r): ReportRow => ({ ...nothing, when: day(r.at), kind: 'feeling', source: 'panel', lang: 'hi-IN', voice: r.voice, engine: ENGINE[r.arm], face_meant: r.meant, face_heard: r.heard, line: SAMPLES.get(r.line_id) ?? null })),
    ...words.rows
      .filter((r) => r.missing + r.added + r.changed > 0)
      .map((r): ReportRow => ({ ...nothing, when: day(words.ran ?? 0), kind: 'word', source: 'samples', lang: r.lang, voice: r.voice, engine: ENGINE[r.arm], face_meant: r.face, take: r.take, words_missing: r.missing, words_added: r.added, words_changed: r.changed, line: SAMPLES.get(r.line) ?? null })),
    ...wrong.map((r): ReportRow => ({ ...nothing, when: day(r.at), kind: 'feeling', source: r.source, lang: r.lang, voice: r.voice, engine: ENGINE[r.arm], face_meant: r.meant, face_heard: r.heard, line: (r.lineId && SAMPLES.get(r.lineId)) || null })),
    ...misses.map((r): ReportRow => ({ ...nothing, when: day(r.at), kind: r.kind, source: 'maker', lang: r.lang, voice: r.voice, engine: ENGINE[r.arm], face_meant: r.face, take: r.take, words_missing: r.missing, words_added: r.added, words_changed: r.changed })),
  ]
}

const COLUMNS: (keyof ReportRow)[] = [
  'when', 'kind', 'source', 'lang', 'voice', 'engine', 'face_meant', 'face_heard', 'take', 'words_missing', 'words_added', 'words_changed', 'line',
]
/** Starts with a byte-order mark, so a spreadsheet shows Hindi letters. */
export function asCsv(rows: ReportRow[]): string {
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  return '\ufeff' + [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((k) => cell(r[k])).join(','))].join('\r\n') + '\r\n'
}
