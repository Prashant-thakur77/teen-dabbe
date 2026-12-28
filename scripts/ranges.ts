// "10-12 friends" in the eleven languages: with the dash as typed, and with the word for "to" as the app writes it now. One take each.
// About 90 calls. Rows go to docs/evidence/ranges.json with what was heard.
import { readFileSync, writeFileSync } from 'node:fs'
import { CAST } from '../shared/cast.ts'
import { withFeeling } from '../shared/line.ts'
import { rangesInWords } from '../shared/ranges.ts'
import { readRanges, type RangeRow } from '../shared/read-ranges.ts'
import { VOICES, type Lang } from '../shared/types.ts'
import { hear, speakLatest } from '../worker/sarvam.ts'
import { at, latestModel, studio } from './studio.ts'

if (!latestModel) {
  console.error('EXPRESSIVE_TTS_MODEL is empty in .env, so there is no performed voice to test.')
  process.exit(1)
}
const t = studio()
const set = JSON.parse(readFileSync(at('docs/evidence/ranges-set.json'), 'utf8')) as { lang: Lang; lines: string[] }[]
const jobs = set.flatMap(({ lang, lines }) => lines.flatMap((typed, i) => [typed, rangesInWords(typed, lang)].map((line) => ({ lang, n: i + 1, dash: line === typed, line }))))

const rows = await Promise.all(jobs.map(async (job): Promise<RangeRow> => {
  const sound = await speakLatest(t, latestModel, withFeeling(job.line, 'laugh'), job.lang, CAST[VOICES[job.n % VOICES.length]!].speaker)
  return { ...job, heard: (await hear(t, sound, job.lang)).text }
}))
writeFileSync(at('docs/evidence/ranges.json'), JSON.stringify({ ran: new Date().toISOString().slice(0, 10), rows }, null, 1) + '\n')
for (const r of rows) console.log(`${r.lang} ${r.dash ? 'dash' : 'word'}  ${r.line}  ->  ${r.heard}`)
const e = readRanges(rows)
console.log(`\nRead digit by digit: ${e.dash.right} of ${e.dash.total} with the dash, ${e.word.right} of ${e.word.total} with the word.`)
