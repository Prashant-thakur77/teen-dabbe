// Does a feeling last to the end of a long line? Nine lines of three sentences, four faces, asked for once, in each sentence, or with each part spoken by itself.
// `--held` runs the nine lines that were kept back, `--whisper` eighteen more that are only whispered. About 300 calls. Finished clips are saved, so a second run costs nothing.
import { readFileSync, writeFileSync } from 'node:fs'
import { CAST } from '../shared/cast.ts'
import { PARTS, readLasting, type Ask, type LastingRow } from '../shared/lasting.ts'
import { partsOf, withFeeling } from '../shared/line.ts'
import { joinMp3 } from '../shared/mp3.ts'
import { FACES, VOICES, type Face, type Lang } from '../shared/types.ts'
import { compareWords } from '../shared/words.ts'
import { hear, speakLatest, speakPlain } from '../worker/sarvam.ts'
import { decode, measure } from './measure.ts'
import { at, latestModel, studio, why } from './studio.ts'

const t = studio()
const which = process.argv.includes('--whisper') ? '-whisper' : process.argv.includes('--held') ? '-held' : ''
const faces: readonly Face[] = which === '-whisper' ? ['whisper'] : FACES
const set = JSON.parse(readFileSync(at(`docs/evidence/long${which}-set.json`), 'utf8')) as { lang: Lang; lines: string[] }[]
const round = (n: number | null, by: number) => (n === null ? null : Math.round(n * by) / by)

/** The laugh at the very end would sit in the last third alone and give it away, so all ways of asking go without it. */
const each = (line: string, face: Face) => withFeeling(line, face).replace(/ \[LAUGH\]$/, '')
/** The first mark stays, the others go. */
const once = (line: string, face: Face) => each(line, face).replace(/(?<=.)<\w+>/gu, '')

const jobs = set.flatMap(({ lang, lines }) => lines.flatMap((line, i) => [
  { lang, line, n: i + 1, face: null, ask: null },
  ...faces.flatMap((face) => (['once', 'each', 'apart'] as Ask[]).map((ask) => ({ lang, line, n: i + 1, face, ask }))),
]))

async function together(clips: ReturnType<typeof speakPlain>[]) {
  const all = await Promise.all(clips)
  const joined = joinMp3(all.map((c) => Buffer.from(c.b64, 'base64')))
  if (!joined) throw new Error('these clips cannot be joined')
  return { ...all[0]!, b64: Buffer.from(joined).toString('base64') }
}

async function one({ lang, line, n, face, ask }: (typeof jobs)[number]): Promise<LastingRow[]> {
  const speaker = CAST[VOICES[(n - 1) % VOICES.length]!].speaker
  const perform = (text: string) => speakLatest(t, latestModel, text, lang, speaker)
  const sound = !face ? await speakPlain(t, line, lang, speaker) : ask === 'apart' ? await together(partsOf(line).map((s) => perform(each(s, face)))) : await perform(ask === 'once' ? once(line, face) : each(line, face))
  const { text } = await hear(t, sound, lang)
  const check = compareWords(line, text, face ?? undefined)
  const lost = check.missing.length + check.added.length + (check.changed?.length ?? 0)
  const samples = decode(Buffer.from(sound.b64, 'base64'))
  // Silence before and after the words belongs to no third.
  let from = 0
  let to = samples.length
  while (from < to && Math.abs(samples[from]!) < 0.01) from++
  while (to > from && Math.abs(samples[to - 1]!) < 0.01) to--
  const third = Math.floor((to - from) / PARTS.length)
  return PARTS.map((part) => {
    const m = measure(samples.subarray(from + (part - 1) * third, from + part * third))
    return { lang, n, face, ask, part, seconds: round(m.seconds, 100)!, loudness: round(m.loudness, 10)!, pitch: round(m.pitch, 10), spread: round(m.spread, 100), voiced: round(m.voiced, 1000)!, lost }
  })
}

const done = await Promise.allSettled(jobs.map(one))
const failed = done.flatMap((d) => (d.status === 'rejected' ? [why(d.reason)] : []))
if (failed.length) {
  console.log(`Not finished: ${failed.length} of ${jobs.length} failed, ${[...new Set(failed)].join('; ')}. Nothing was saved. Run it again.`)
  process.exit(1)
}
const rows = done.flatMap((d) => (d.status === 'fulfilled' ? d.value : []))
writeFileSync(at(`docs/evidence/lasting${which}.json`), JSON.stringify({ ran: new Date().toISOString().slice(0, 10), rows }, null, 1) + '\n')
for (const a of readLasting(rows)!) console.log(`${a.ask}: named right in each third ${a.named.map((x) => `${x.right}/${x.total}`).join(', ')}; every word in ${a.whole.right}/${a.whole.total}. ${a.byFace.map((f) => `${f.face} ${f.named.map((x) => x.right).join('-')}`).join(', ')}`)
