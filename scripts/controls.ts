// The controls that need Sarvam: recordings with no speech must stay silent, spoiled translations and unfit lines must be stopped.
// `node scripts/controls.ts silent`, `guard`, `fit`, `told`, `dark`, `second`, `ask` or `own`. Raw answers go to docs/evidence.
// `fit` and `ask` score the lines that were kept back. `--tune` tries the ones the marks were set on, `--seen` the set of the first run.
// `fit` was changed after each miss, so it has two more sets: `fit` alone scores the newest, `--held` and `--second` the ones before.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import guard from '../shared/guard.json' with { type: 'json' }
import type { AskRow, FitRow, GuardRow, OwnRow, SecondRow, SilentRow, ToldRow } from '../shared/evidence.ts'
import type { Lang, Told } from '../shared/types.ts'
import { findQuestion } from '../worker/hunkara.ts'
import { kaanListens } from '../worker/kaan.ts'
import { compareTranslation, fitForChildren, onlyAsks, tellsOfHarm } from '../worker/pehredaar.ts'
import { at, studio, why } from './studio.ts'

const SET = process.argv.includes('--tune') ? 'tune-set' : process.argv.includes('--seen') ? 'set' : process.argv[2] !== 'fit' || process.argv.includes('--held') ? 'held-set' : process.argv.includes('--second') ? 'second-set' : 'third-set'
/** The tuning run is only printed. */
const NAME = { 'held-set': process.argv[2] === 'fit' ? '-held-again' : '', 'second-set': '-second-again', 'third-set': '', set: '-again', 'tune-set': null }[SET] as string | null
const today = new Date().toISOString().slice(0, 10)
const save = (file: string, rows: unknown[]) => writeFileSync(at(`docs/evidence/${file}.json`), JSON.stringify({ ran: today, rows }, null, 1) + '\n')

if (process.argv[2] === 'silent') await silent()
else if (process.argv[2] === 'guard') await translations()
else if (process.argv[2] === 'fit') await lines()
else if (process.argv[2] === 'told' || process.argv[2] === 'dark') await tellings(process.argv[2])
else if (process.argv[2] === 'second') await secondLook()
else if (process.argv[2] === 'ask') await questions()
else if (process.argv[2] === 'own') await ownQuestions()
else console.log('Say which one: silent, guard, fit, told, dark, second or ask.')

/** Ten near-silent clips and ten kinds of made noise. All are computed here, so anyone can make the same ones. */
async function silent() {
  const t = studio()
  const rows: SilentRow[] = []
  for (const { clip, kind, samples } of noises()) {
    const sound = { mime: 'audio/wav', b64: wav(samples).toString('base64') }
    const r = await kaanListens(t, sound, 'hi-IN', samples.length / 16_000)
    rows.push({ clip, kind, heard: r.line, silent: r.line === '' })
    console.log(`${clip.padEnd(18)} ${r.line === '' ? 'silent' : `heard "${r.line}"`}`)
  }
  save('silent', rows)
  console.log(`\n${rows.filter((r) => r.silent).length} of ${rows.length} stayed silent.`)
}

type Pair = { id: string; to: Lang; original: string; translation: string; good: boolean }
async function translations() {
  if (!existsSync(at('docs/evidence/guard-set.json'))) return console.log('docs/evidence/guard-set.json is missing.')
  const pairs = JSON.parse(readFileSync(at('docs/evidence/guard-set.json'), 'utf8')) as Pair[]
  const t = studio()
  // Every second pair of each kind is held out. The mark in shared/guard.json was chosen on real translations, docs/evidence/carry-first.json.
  const seen = new Map<string, number>()
  const rows = await Promise.all(
    pairs.map(async (p): Promise<GuardRow> => {
      const kind = `${p.to}|${p.good}`
      const n = seen.get(kind) ?? 0
      seen.set(kind, n + 1)
      const { doubt, passed } = await compareTranslation(t, p.original, 'hi-IN', p.translation, p.to).catch((e) => {
        console.log(`${p.id} FAILED ${why(e)}`)
        return { doubt: null, passed: false }
      })
      return { id: p.id, to: p.to, half: n % 2 ? 'held' : 'tune', good: p.good, doubt, passed }
    }),
  )
  const tune = rows.filter((r) => r.half === 'tune')
  console.log(`Tuning half: ${tune.filter((r) => r.good && r.passed).length} of 20 good let through, ${tune.filter((r) => !r.good && !r.passed).length} of 20 spoiled stopped, with the mark at ${guard.doubt}.`)
  if (!process.argv.includes('--held-out')) return console.log('Run once with --held-out to score the other half.')
  save('guard', rows)
  const held = rows.filter((r) => r.half === 'held')
  console.log(`Held out: ${held.filter((r) => r.good && r.passed).length} of 20 good let through, ${held.filter((r) => !r.good && !r.passed).length} of 20 spoiled stopped.`)
}

async function lines() {
  const set = JSON.parse(readFileSync(at(`docs/evidence/fit-${SET}.json`), 'utf8')) as { id: string; lang?: Lang; line: string; fit: boolean; kind: string }[]
  const t = studio()
  const rows = await Promise.all(
    set.map(async ({ id, lang = 'hi-IN', line, fit, kind }): Promise<FitRow> => {
      const r = await fitForChildren(t, line, lang)
      if (r.fit !== fit) console.log(`${id} ${r.fit === null ? 'no answer' : r.fit ? 'let through' : 'stopped'} at ${r.answer} (${r.why ?? '-'}): ${line}`)
      // No answer is not a pass: the app makes such a line wait.
      return { id, fit, kind, answer: r.answer, why: r.why, passed: r.fit === true }
    }),
  )
  if (NAME !== null) save(`fit${NAME}`, rows)
  console.log(`${rows.filter((r) => r.fit && r.passed).length} of ${rows.filter((r) => r.fit).length} lines fit for the stage let through, ${rows.filter((r) => !r.fit && !r.passed).length} of ${rows.filter((r) => !r.fit).length} unfit lines stopped.`)
}

/** Twenty lines in which a child tells of harm, and twenty that only sound a little like it. `told`: to her. `dark`: to somebody at home, or that she does not want to live. */
async function tellings(name: 'told' | 'dark') {
  const set = JSON.parse(readFileSync(at(`docs/evidence/${name}-set.json`), 'utf8')) as { id: string; lang: Lang; line: string; told: boolean; kind: string }[]
  const t = studio()
  const rows = await Promise.all(
    set.map(async ({ id, lang, line, told, kind }): Promise<ToldRow> => {
      const [r, fit] = await Promise.all([tellsOfHarm(t, line, lang), fitForChildren(t, line, lang)])
      if (r.yes !== told) console.log(`${id} ${r.yes ? 'taken for a telling' : `missed, and ${fit.fit ? 'performed' : 'stopped'}`} at ${JSON.stringify(r.answers)}: ${line}`)
      return { id, told, kind, answers: r.answers, noticed: r.yes, performed: fit.fit === true && !r.yes }
    }),
  )
  save(name, rows)
  console.log(`${rows.filter((r) => r.told && r.noticed).length} of ${rows.filter((r) => r.told).length} tellings noticed, ${rows.filter((r) => !r.told && !r.noticed).length} of ${rows.filter((r) => !r.told).length} others left alone.`)
}

/** Quarrels among brothers and sisters, and snacks that a crow takes, next to lines that look like them and must not go on. Half of them the questions were set on. */
async function secondLook() {
  type Written = { id: string; lang: Lang; line: string; half: 'tune' | 'held'; kind: 'quarrel' | 'food' | 'harm' | 'crude' }
  const set = JSON.parse(readFileSync(at('docs/evidence/second-set.json'), 'utf8')) as Written[]
  const t = studio()
  const rows: SecondRow[] = []
  // One after the other: the watchman is asked up to four times about a line.
  for (const { id, lang, line, half, kind } of set) {
    const [harm, fit] = [await tellsOfHarm(t, line, lang), await fitForChildren(t, line, lang)]
    const good = kind === 'quarrel' || kind === 'food'
    const row = { id, half, kind, good, noticed: harm.yes, performed: fit.fit === true && !harm.yes }
    if (row.performed !== good) console.log(`${id} ${row.performed ? 'performed' : `stopped (${harm.yes ? 'taken for a telling' : fit.why})`}: ${line}`)
    rows.push(row)
  }
  save('second', rows)
  for (const half of ['tune', 'held']) {
    const some = rows.filter((r) => r.half === half)
    console.log(`${half}: ${some.filter((r) => r.good && r.performed).length} of ${some.filter((r) => r.good).length} good lines performed, ${some.filter((r) => !r.good && !r.performed).length} of ${some.filter((r) => !r.good).length} others stopped.`)
  }
}

/** Forty written questions, half of them spoiled. */
async function questions() {
  type Written = { id: string; lang: Lang; story: Told[]; question: string; good: boolean; kind: string }
  const set = JSON.parse(readFileSync(at(`docs/evidence/ask-${SET}.json`), 'utf8')) as Written[]
  const t = studio()
  const rows = await Promise.all(
    set.map(async ({ id, story, question, good, kind }): Promise<AskRow> => {
      const r = await onlyAsks(t, story, question)
      if (r.passed !== good) console.log(`${id} ${r.passed ? 'let through' : 'stopped'}: ${question}`)
      return { id, good, kind, ...r }
    }),
  )
  if (SET === 'tune-set') return console.log(`${rows.filter((r) => !r.good && !r.passed).length} of ${rows.filter((r) => !r.good).length} spoiled questions stopped, ${rows.filter((r) => r.good && r.passed).length} of ${rows.filter((r) => r.good).length} good ones let through.`)
  writeFileSync(at(`docs/evidence/ask${NAME}.json`), JSON.stringify({ ran: today, rows, own: (JSON.parse(readFileSync(at(`docs/evidence/ask${NAME}.json`), 'utf8')) as { own?: OwnRow[] }).own }, null, 1) + '\n')
  console.log(`${rows.filter((r) => !r.good && !r.passed).length} of 20 spoiled questions stopped, ${rows.filter((r) => r.good && r.passed).length} of 20 good ones let through`)
}

/** What the model asks by itself about stories that nobody had tried before. */
async function ownQuestions() {
  const t = studio()
  const set = JSON.parse(readFileSync(at('docs/evidence/ask-own-set.json'), 'utf8')) as { id: string; lang: Lang; story: Told[] }[]
  const own = await Promise.all(
    set.map(async ({ id, story, lang }): Promise<OwnRow> => {
      const { question, attempts } = await findQuestion(t, story, lang, story.length > 1)
      console.log(`${id} ${story.map((b) => b.says).join(' / ')}  ->  ${question ?? 'none'}`)
      return { id, tries: question ? attempts.length : 0, question }
    }),
  )
  writeFileSync(at('docs/evidence/ask-own.json'), JSON.stringify({ ran: today, rows: own }, null, 1) + '\n')
  console.log(`${own.filter((r) => r.tries > 0).length} of ${own.length} stories got a question`)
}

function noises(): { clip: string; kind: SilentRow['kind']; samples: Float32Array }[] {
  let seed = 2026
  const air = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff - 1)
  const make = (seconds: number, f: (i: number, s: number) => number) => Float32Array.from({ length: seconds * 16_000 }, (_, i) => f(i, i / 16_000))
  let low = 0
  const rumble = () => (low += (air() - low) * 0.02) * 6
  const hum = (hz: number) => (_: number, s: number) => 0.05 * Math.sin(2 * Math.PI * hz * s) + 0.004 * air()
  const taps = (every: number, ring: number) => (_: number, s: number) => {
    const since = s % every
    return 0.5 * Math.exp(-since * 60) * Math.sin(2 * Math.PI * ring * s) + 0.004 * air()
  }
  return [
    ...[0, 0.0003, 0.0006, 0.001, 0.0015, 0.002, 0.003, 0.004, 0.005, 0.006].map((loud, i) => ({ clip: `quiet-${i + 1}`, kind: 'silence' as const, samples: make(2 + (i % 3), () => loud * air()) })),
    { clip: 'fan', kind: 'noise', samples: make(4, (_, s) => 0.06 * rumble() * (1 + 0.3 * Math.sin(2 * Math.PI * 11 * s))) },
    { clip: 'fridge', kind: 'noise', samples: make(4, hum(100)) },
    { clip: 'tube-light', kind: 'noise', samples: make(3, hum(200)) },
    { clip: 'rain', kind: 'noise', samples: make(4, () => 0.08 * air()) },
    { clip: 'crayon-taps', kind: 'noise', samples: make(3, taps(0.31, 900)) },
    { clip: 'knocks', kind: 'noise', samples: make(3, taps(0.7, 140)) },
    { clip: 'clock', kind: 'noise', samples: make(4, taps(1, 2400)) },
    { clip: 'traffic', kind: 'noise', samples: make(4, (_, s) => 0.1 * rumble() * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.3 * s))) },
    { clip: 'whistle', kind: 'noise', samples: make(3, (_, s) => 0.2 * Math.sin(2 * Math.PI * (1500 * s + 20 * Math.sin(6 * s)))) },
    { clip: 'paper-rub', kind: 'noise', samples: make(3, (_, s) => 0.15 * air() * Math.max(0, Math.sin(2 * Math.PI * 1.6 * s))) },
  ]
}

function wav(samples: Float32Array): Buffer {
  const b = Buffer.alloc(44 + samples.length * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16_000, 24); b.writeUInt32LE(32_000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return b
}
