// The casting trial. Every candidate says the same neutral line with all four faces. We measure each clip and then listen.
import { mkdirSync, writeFileSync } from 'node:fs'
import { withFeeling } from '../shared/line.ts'
import { FACES, type VoiceId } from '../shared/types.ts'
import { compareWords } from '../shared/words.ts'
import { hear, speakLatest } from '../worker/sarvam.ts'
import { decode, measure, type Measured } from './measure.ts'
import { at, latestModel, studio, why } from './studio.ts'

const CANDIDATES: Record<VoiceId, string[]> = {
  raja: ['ashok_hi_character', 'advait_hi_character', 'mahesh_hi_documentary', 'shubh_hi_stories_mixed'],
  billi: ['chhavi_hi_kids', 'ritu_hi_kids', 'shalini_hi_companion'],
  dost: ['kunal_hi_kids', 'mohit_hi_conversational', 'rehan_hi_social'],
  daadi: ['roopa_hi_narration', 'suman_hi_companion', 'roopa_hi_companion'],
}
const LINE = 'यह मेरा आम है।'

const t = studio()
mkdirSync(at('.cache/cast/'), { recursive: true })
const rows: string[] = []
for (const [role, speakers] of Object.entries(CANDIDATES)) {
  for (const speaker of speakers) {
    const cells = await Promise.all(
      FACES.map(async (face) => {
        try {
          const clip = await speakLatest(t, latestModel, withFeeling(LINE, face), 'hi-IN', speaker)
          const sound = Buffer.from(clip.b64, 'base64')
          const check = compareWords(LINE, (await hear(t, clip, 'hi-IN')).text, face)
          const m = measure(decode(sound))
          const file = `${speaker}-${face}.mp3`
          writeFileSync(at(`.cache/cast/${file}`), sound)
          console.log(`${role.padEnd(6)} ${speaker.padEnd(26)} ${face.padEnd(8)} ${show(m)}  ${check.clean ? 'words right' : 'WORDS OFF'}${clip.warnings.length ? '  FEELING CHANGED' : ''}`)
          return `<td><audio controls preload="none" src="${file}"></audio><br>${show(m)}${check.clean ? '' : '<br><b>words off</b>'}</td>`
        } catch (e) {
          console.log(`${role.padEnd(6)} ${speaker.padEnd(26)} ${face.padEnd(8)} FAILED ${why(e)}`)
          return '<td>failed</td>'
        }
      }),
    )
    rows.push(`<tr><th>${role}</th><th>${speaker}</th>${cells.join('')}</tr>`)
  }
}
writeFileSync(
  at('.cache/cast/index.html'),
  `<!doctype html><meta charset="utf-8"><title>Casting</title><style>body{font:16px system-ui}td,th{padding:8px;text-align:left;border-bottom:1px solid #ccc}audio{width:210px}</style><h1>${LINE}</h1><table><tr><th>Role<th>Voice${FACES.map((f) => `<th>${f}`).join('')}</tr>${rows.join('')}</table>`,
)
console.log('\nOpen .cache/cast/index.html and listen. A whisper with more than a third voiced is only soft speech.')

function show(m: Measured): string {
  return `${m.seconds.toFixed(1)} s, ${m.loudness.toFixed(0)} dB, ${m.pitch ? `${m.pitch.toFixed(0)} Hz` : 'no pitch'}, ${(m.voiced * 100).toFixed(0)}% voiced`
}
