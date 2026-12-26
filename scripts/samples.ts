// Makes every stored clip with the same rule the app uses: speak, listen back, once more if a word is off, keep the better take.
// Clips are saved exactly as Sarvam sent them. `--only h1,n1-sad` makes just those, and `--new` asks for fresh takes.
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { CAST } from '../shared/cast.ts'
import type { WordRow } from '../shared/evidence.ts'
import { withFeeling } from '../shared/line.ts'
import { AND_THEN, andThenClip, FITTING, FOOT_ASKS, HOME, HOME_FOUR, NEUTRAL } from '../shared/lines.ts'
import { THREES, threeClip } from '../shared/threes.ts'
import { BOARD, MANGO_AS, NEW_IN_MANGO } from '../shared/voices.ts'
import { FACES, VOICES, type Beat, type Face, type Lang, type VoiceId } from '../shared/types.ts'
import { bestOfTwo } from '../worker/natak.ts'
import type { SampleClip } from '../worker/samples.ts'
import { speakLatest, speakPlain } from '../worker/sarvam.ts'
import { at, latestModel, studio, why } from './studio.ts'

type Job = { id: string; line: string; lang: Lang; face: Face; voice: VoiceId; arm: 'latest' | 'flat'; counted?: Pick<SampleClip, 'line' | 'set'> }
const hi = 'hi-IN' as const
const jobs: Job[] = [
  ...[...HOME, HOME_FOUR].map((b): Job => ({ id: b.id, line: b.line, lang: hi, face: b.face, voice: b.voice, arm: 'latest' })),
  ...HOME.flatMap((b): Job[] => [
    { id: `${b.id}-en`, line: b.english, lang: 'en-IN', face: b.face, voice: b.voice, arm: 'latest' },
    { id: `${b.id}-ta`, line: b.tamil, lang: 'ta-IN', face: b.face, voice: b.voice, arm: 'latest' },
  ]),
  { id: 'h4-ta', line: HOME_FOUR.tamil, lang: 'ta-IN', face: HOME_FOUR.face, voice: HOME_FOUR.voice, arm: 'latest' },
  { id: 'n1-plain', line: NEUTRAL[0]!.line, lang: hi, face: 'sad', voice: NEUTRAL[0]!.voice, arm: 'flat' },
  ...BOARD.slice(1).flatMap((b) => FACES.map((face): Job => ({ id: `${b.id}-${face}`, line: b.line, lang: hi, face, voice: b.voice, arm: 'latest' }))),
  ...NEW_IN_MANGO.map((m): Job => ({ id: m.id, line: m.line, lang: m.lang, ...MANGO_AS, arm: 'latest' })),
  ...THREES.map((n): Job => ({ id: threeClip(n.id), line: n.word, lang: n.lang, face: 'laugh', voice: 'raja', arm: 'flat' })),
  ...FACES.map((face): Job => ({ id: andThenClip(face), line: AND_THEN.line, lang: hi, face, voice: AND_THEN.voice, arm: 'latest' })),
  ...Object.entries(FOOT_ASKS).map(([who, a]): Job => ({ id: `foot-${who}`, ...a, arm: 'latest' })),
  ...VOICES.map((v): Job => ({ id: `v-${v}`, line: 'एक, दो, तीन।', lang: hi, face: 'laugh', voice: v, arm: 'flat' })),
  ...FITTING.flatMap((l) => (['latest', 'flat'] as const).map((arm): Job => ({ id: `${l.id}-${arm}`, line: l.line, lang: hi, face: l.face, voice: l.voice, arm, counted: { line: l.id, set: 'fitting' } }))),
  ...NEUTRAL.flatMap((l) => FACES.map((face): Job => ({ id: `${l.id}-${face}`, line: l.line, lang: hi, face, voice: l.voice, arm: 'latest', counted: { line: l.id, set: 'neutral' } }))),
]
const only = process.argv.includes('--only') ? new Set(process.argv[process.argv.indexOf('--only') + 1]!.split(',')) : null

if (!latestModel) {
  console.error('EXPRESSIVE_TTS_MODEL is empty in .env, so there is no performed voice to record.')
  process.exit(1)
}
const t = studio(process.argv.includes('--new'))
for (const dir of ['home', 'c']) mkdirSync(at(`public/sample/${dir}/`), { recursive: true })

const home = JSON.parse(readFileSync(at('shared/home-clips.json'), 'utf8')) as { standin: boolean; files: Record<string, string>; beats?: Record<string, Beat[]> }
if (home.standin) home.files = {}
const beatsOfHome: Record<string, Beat[]> = home.standin ? {} : (home.beats ?? {})
let counted = (JSON.parse(readFileSync(at('worker/clips.json'), 'utf8')) as SampleClip[]).filter((c) => !c.standin)
const wordsFile = JSON.parse(readFileSync(at('docs/evidence/words.json'), 'utf8')) as { ran: string | null; rows: (WordRow & { request_id?: string })[] }

async function make(job: Job): Promise<string> {
  const speaker = CAST[job.voice].speaker
  const speak = () =>
    job.arm === 'latest' ? speakLatest(t, latestModel, withFeeling(job.line, job.face), job.lang, speaker) : speakPlain(t, job.line, job.lang, speaker)
  const { spoken, check, beats, tries } = await bestOfTwo(t, job, speak)
  const sound = Buffer.from(spoken.b64, 'base64')
  const name = createHash('sha256').update(sound).digest('hex').slice(0, 16)
  const ext = spoken.mime === 'audio/wav' ? 'wav' : 'mp3'
  if (!job.counted || job.id.startsWith('n1-')) {
    home.files[job.id] = `/sample/home/${job.id}.${name.slice(0, 8)}.${ext}`
    writeFileSync(at(`public${home.files[job.id]}`), sound)
    if (beats) beatsOfHome[job.id] = beats
    else delete beatsOfHome[job.id]
  }
  if (job.counted) {
    writeFileSync(at(`public/sample/c/${name}.${ext}`), sound)
    counted = counted.filter((c) => !(c.line === job.counted!.line && c.face === job.face && c.arm === job.arm))
    counted.push({ ...job.counted, face: job.face, voice: job.voice, arm: job.arm, file: `${name}.${ext}`, standin: false })
    const mine = (r: WordRow) => r.line === job.counted!.line && r.face === job.face && r.arm === job.arm
    // A clip made again keeps its earlier takes in the count. Only a saved reply, which has the same request id, is not counted twice.
    const again = new Set(tries.map((x) => x.requestId))
    const before = wordsFile.rows.filter((r) => mine(r) && r.voice === job.voice && r.request_id && !again.has(r.request_id)).map((r) => ({ ...r, kept: false }))
    wordsFile.rows = wordsFile.rows.filter((r) => !mine(r))
    before.forEach((r, i) => (r.take = i + 1))
    wordsFile.rows.push(...before, ...tries.map((x, i) => ({
      line: job.counted!.line, lang: job.lang, face: job.face, voice: job.voice, arm: job.arm, take: before.length + i + 1, kept: x.kept,
      missing: x.check.missing.length, added: x.check.added.length, changed: x.check.changed?.length ?? 0, ...(x.requestId ? { request_id: x.requestId } : {}),
    })))
  }
  return `${check.clean ? 'clean' : `missing ${check.missing.join(' ') || '-'}, added ${check.added.join(' ') || '-'}, perhaps changed ${check.changed?.length ?? 0}`}, takes ${tries.length}, ${Math.round(sound.length / 1024)} KB`
}

const results = await Promise.allSettled(
  jobs.filter((j) => !only || only.has(j.id)).map(async (job) => {
    try {
      console.log(`${job.id.padEnd(12)} ${await make(job)}`)
    } catch (e) {
      console.log(`${job.id.padEnd(12)} FAILED ${why(e)}`)
      throw e
    }
  }),
)
const failed = results.filter((r) => r.status === 'rejected').length
const done = failed === 0 && jobs.every((j) => (j.counted ? counted.some((c) => c.line === j.counted!.line && c.face === j.face && c.arm === j.arm) : home.files[j.id]))

const order = (r: { line: string; face: Face; arm: string }) => `${r.line}|${FACES.indexOf(r.face)}|${r.arm}`
if (done) {
  counted.sort((a, b) => order(a).localeCompare(order(b)))
  wordsFile.rows.sort((a, b) => `${order(a)}|${a.take}`.localeCompare(`${order(b)}|${b.take}`))
  writeFileSync(at('shared/home-clips.json'), JSON.stringify({ standin: false, files: home.files, beats: beatsOfHome }) + '\n')
  writeFileSync(at('worker/clips.json'), JSON.stringify(counted, null, 1) + '\n')
  writeFileSync(at('docs/evidence/words.json'), JSON.stringify({ ran: new Date().toISOString().slice(0, 10), rows: wordsFile.rows }, null, 1) + '\n')
  // Files nothing points to any more.
  const used = new Set([...Object.values(home.files), ...counted.map((c) => `/sample/c/${c.file}`)])
  for (const dir of ['home', 'c']) for (const f of readdirSync(at(`public/sample/${dir}/`))) if (!used.has(`/sample/${dir}/${f}`)) rmSync(at(`public/sample/${dir}/${f}`))
  console.log(`\nAll ${jobs.length} clips are ready. Listen to each one before you publish it.`)
} else {
  console.log(`\nNot finished: ${failed} failed. The lists are unchanged. Run it again; finished clips are not asked for twice.`)
  process.exit(1)
}
