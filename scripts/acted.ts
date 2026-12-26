// Measures the clips of `npm run eleven`: how the sound of a line changes with the face. The clips are read from .cache, so this makes no new calls.
import { readFileSync, writeFileSync } from 'node:fs'
import { CAST } from '../shared/cast.ts'
import { readActed, type ActedRow } from '../shared/acted.ts'
import { withFeeling } from '../shared/line.ts'
import { FACES, VOICES, type Lang } from '../shared/types.ts'
import { speakLatest, speakPlain } from '../worker/sarvam.ts'
import { decode, measure } from './measure.ts'
import { at, latestModel, studio } from './studio.ts'

const t = studio()
const set = JSON.parse(readFileSync(at('docs/evidence/eleven-set.json'), 'utf8')) as { lang: Lang; lines: string[] }[]
const round = (n: number | null, by: number) => (n === null ? null : Math.round(n * by) / by)
const rows: ActedRow[] = []
for (const { lang, lines } of set) {
  for (const [i, line] of lines.entries()) {
    for (const face of [...FACES, null]) {
      const speaker = CAST[VOICES[i % VOICES.length]!].speaker
      const sound = await (face ? speakLatest(t, latestModel, withFeeling(line, face), lang, speaker) : speakPlain(t, line, lang, speaker))
      const m = measure(decode(Buffer.from(sound.b64, 'base64')))
      rows.push({ lang, n: i + 1, face, seconds: round(m.seconds, 100)!, loudness: round(m.loudness, 10)!, pitch: round(m.pitch, 10), spread: round(m.spread, 100), voiced: round(m.voiced, 1000)! })
    }
  }
}
writeFileSync(at('docs/evidence/acted.json'), JSON.stringify({ ran: new Date().toISOString().slice(0, 10), rows }, null, 1) + '\n')
const a = readActed(rows)!
console.log(`Named right in ${a.all.right} of ${a.all.total}, without the laugh ${a.noLaugh.right} of ${a.noLaugh.total}.`)
