// Records the questions the pages read out, for people who cannot read them: 17 short lines in 11 languages.
// Same rule as every other clip: speak, listen back, once more if a word is off, keep the better take.
// Only lines whose words have changed are asked for again. `--new` asks for all of them.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { PAGE_READER } from '../shared/cast.ts'
import { SAID, saidName, type SaidList } from '../shared/page-voice.ts'
import { bestOfTwo } from '../worker/natak.ts'
import { speakPlain } from '../worker/sarvam.ts'
import { at, studio, why } from './studio.ts'
import { pageText } from './texts.ts'

const LIST = at('public/say/list.json')
const t = studio(process.argv.includes('--new'))
const old = existsSync(LIST) ? (JSON.parse(readFileSync(LIST, 'utf8')) as SaidList) : null
if (!old || old.standin) rmSync(at('public/say/'), { recursive: true, force: true })
const list: SaidList = { standin: false, files: {} }
let bad = 0

for (const [lang, text] of pageText) {
  mkdirSync(at(`public/say/${lang}/`), { recursive: true })
  const files: Record<string, string> = {}
  await Promise.all(SAID.map(async (key) => {
    const line = text[key]
    const mark = createHash('sha256').update(line).digest('hex')
    const file = `/say/${lang}/${saidName(key, mark, 'mp3')}`
    try {
      const { spoken, check } = await bestOfTwo(t, { line, lang, face: 'sad' }, () => speakPlain(t, line, lang, PAGE_READER[lang]))
      writeFileSync(at(`public${file}`), Buffer.from(spoken.b64, 'base64'))
      files[key] = file
      if (!check.clean) console.log(`${lang} ${key}: listen to this one. Said "${line}", heard "${check.heard}"`)
    } catch (e) {
      bad++
      console.log(`${lang} ${key} FAILED ${why(e)}`)
    }
  }))
  list.files[lang] = files
  const past = old && !old.standin ? Object.values(old.files[lang] ?? {}) : []
  for (const f of past) if (!Object.values(files).includes(f)) rmSync(at(`public${f}`), { force: true })
  console.log(`${lang}  ${Object.keys(files).length} of ${SAID.length}`)
}
writeFileSync(LIST, JSON.stringify(list) + '\n')
if (bad) process.exit(1)
