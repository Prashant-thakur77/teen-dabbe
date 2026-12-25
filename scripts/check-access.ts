// One short request to each Sarvam product the app uses. Says yes or no and how long it took.
import { compareTranslation, fitForChildren } from '../worker/pehredaar.ts'
import { readFileSync } from 'node:fs'
import { findQuestion } from '../worker/hunkara.ts'
import { hear, readHandwriting, speakLatest, speakPlain, translate, transliterate, type Spoken } from '../worker/sarvam.ts'
import { CAST } from '../shared/cast.ts'
import { latestModel, studio, why } from './studio.ts'

const t = studio()
let failed = 0
async function check<T>(name: string, work: () => Promise<T>, show: (r: T) => string): Promise<T | null> {
  const began = Date.now()
  try {
    const r = await work()
    console.log(`yes  ${name.padEnd(28)} ${String(Date.now() - began).padStart(6)} ms  ${show(r)}`)
    return r
  } catch (e) {
    failed++
    console.log(`NO   ${name.padEnd(28)} ${why(e)}`)
    return null
  }
}
const size = (s: Spoken) => `${Math.round((s.b64.length * 3) / 4096)} KB ${s.mime}${s.warnings.length ? `, ${s.warnings.length} warning` : ''}`
const line = 'मेरा आम कहाँ गया?'

const plain = await check('Bulbul v4 Flash', () => speakPlain(t, line, 'hi-IN', CAST.raja.speaker), size)
if (latestModel) await check("Sarvam's latest TTS model", () => speakLatest(t, latestModel, `<angry>${line}`, 'hi-IN', CAST.raja.speaker), size)
else console.log("NO   Sarvam's latest TTS model    EXPRESSIVE_TTS_MODEL is empty in .env")
if (plain) await check('Saaras v4', () => hear(t, plain, 'hi-IN'), (h) => h.text)
await check('Mayura', () => translate(t, 'mayura', line, 'hi-IN', 'ta-IN', 'Male'), String)
await check('Sarvam Translate', () => translate(t, 'sarvam-translate', line, 'hi-IN', 'ta-IN', 'Male'), String)
await check('Transliterate', () => transliterate(t, 'mera aam kahan gaya', 'hi-IN'), String)
await check('Sarvam Prism, suits a child', () => fitForChildren(t, line), (r) => String(r.fit))
await check('Sarvam Prism, translation', () => compareTranslation(t, line, 'hi-IN', 'என் மாம்பழம் எங்கே போச்சு?', 'ta-IN'), (r) => `adds ${r.adds}, loses ${r.loses}`)
await check('Sarvam 105B', () => findQuestion(t, [{ says: line, feeling: 'sad' }], 'hi-IN', false), (r) => r.question ?? 'no question passed')
const photo = { name: 'page.jpg', bytes: new Uint8Array(readFileSync('public/paper/made-photo.jpg')) }
await check('Document AI', () => readHandwriting(t, [photo], 'hi-IN'), (r) => Object.values(r).join(' ').slice(0, 60) || 'no words')
process.exit(failed ? 1 : 0)
