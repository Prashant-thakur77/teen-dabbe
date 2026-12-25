// Three short lines in each of the eleven languages: performed in four feelings, and read plainly as the control. One take each.
// About 330 calls. Rows go to docs/evidence/eleven.json with what was heard, so a speaker of the language can check them.
import { readFileSync, writeFileSync } from 'node:fs'
import { CAST } from '../shared/cast.ts'
import { readEleven, type ElevenRow } from '../shared/evidence.ts'
import { withFeeling } from '../shared/line.ts'
import { FACES, VOICES, type Lang } from '../shared/types.ts'
import { compareWords } from '../shared/words.ts'
import { hear, SarvamError, speakLatest, speakPlain } from '../worker/sarvam.ts'
import { at, latestModel, studio, why } from './studio.ts'

if (!latestModel) {
  console.error('EXPRESSIVE_TTS_MODEL is empty in .env, so there is no performed voice to test.')
  process.exit(1)
}
const t = studio()
const set = JSON.parse(readFileSync(at('docs/evidence/eleven-set.json'), 'utf8')) as { lang: Lang; lines: string[] }[]
const jobs = set.flatMap(({ lang, lines }) => lines.flatMap((line, i) => [...FACES, null].map((face) => ({ lang, line, n: i + 1, face, voice: VOICES[i % VOICES.length]! }))))

async function one({ lang, line, n, face, voice }: (typeof jobs)[number]): Promise<ElevenRow> {
  const speaker = CAST[voice].speaker
  const row = { lang, n, face, voice, line }
  const sound = await (face ? speakLatest(t, latestModel, withFeeling(line, face), lang, speaker) : speakPlain(t, line, lang, speaker)).catch((e: unknown) => {
    // Refused is a result. Anything else is a bad connection, and the whole run has to be done again.
    if (e instanceof SarvamError && [400, 422].includes(e.status)) return null
    throw e
  })
  if (!sound) return { ...row, said: false, heard: '', missing: 0, added: 0, changed: 0 }
  const { text } = await hear(t, sound, lang)
  const check = compareWords(line, text, face ?? undefined)
  return { ...row, said: true, heard: text, missing: check.missing.length, added: check.added.length, changed: check.changed?.length ?? 0 }
}

const done = await Promise.allSettled(jobs.map(async (job) => {
  const r = await one(job).catch((e: unknown) => {
    console.log(`${job.lang} ${job.n} ${job.face ?? 'plain'}  FAILED ${why(e)}`)
    throw e
  })
  if (!r.said || r.missing + r.added + r.changed) console.log(`${r.lang} ${r.n} ${(r.face ?? 'plain').padEnd(8)} ${r.said ? `${r.line}  ->  ${r.heard}` : 'refused'}`)
  return r
}))
const rows = done.flatMap((d) => (d.status === 'fulfilled' ? [d.value] : []))
if (rows.length < jobs.length) {
  console.log(`\nNot finished: ${jobs.length - rows.length} failed. Nothing was saved. Run it again; finished clips are not asked for twice.`)
  process.exit(1)
}
writeFileSync(at('docs/evidence/eleven.json'), JSON.stringify({ ran: new Date().toISOString().slice(0, 10), rows }, null, 1) + '\n')
const e = readEleven(rows)!
console.log(`\nEvery word came back in ${e.latest.right} of ${e.latest.total} performed clips and ${e.flat.right} of ${e.flat.total} plain ones.`)
