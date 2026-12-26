// Stops a release that has a stand-in sound, a missing clip, a key or the early-access model id in it.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { MOST_CLIP_BYTES } from '../shared/lines.ts'
import { SAID, saidName, type SaidList } from '../shared/page-voice.ts'
import type { SampleClip } from '../worker/samples.ts'
import { at, secrets } from './studio.ts'
import { pageText } from './texts.ts'

const wrong: string[] = []
const home = JSON.parse(readFileSync(at('shared/home-clips.json'), 'utf8')) as { standin: boolean; files: Record<string, string> }
const counted = JSON.parse(readFileSync(at('worker/clips.json'), 'utf8')) as SampleClip[]
if (home.standin || counted.some((c) => c.standin)) wrong.push('Stand-in sounds are still in use. Run: npm run samples')
if (counted.length !== 56) wrong.push(`The ear game has ${counted.length} clips and needs 56.`)
for (const f of [...Object.values(home.files), ...counted.map((c) => `/sample/c/${c.file}`)]) {
  if (!existsSync(at(`public${f}`))) wrong.push(`${f} is missing.`)
  else if (statSync(at(`public${f}`)).size > MOST_CLIP_BYTES) wrong.push(`${f} is over ${MOST_CLIP_BYTES / 1000} KB.`)
}
const said = existsSync(at('public/say/list.json')) ? (JSON.parse(readFileSync(at('public/say/list.json'), 'utf8')) as SaidList) : null
if (!said || said.standin) wrong.push('The pages have no reading voice yet. Run: npm run page-voice')
else {
  for (const [lang, text] of pageText) {
    for (const key of SAID) {
      const file = `/say/${lang}/${saidName(key, createHash('sha256').update(text[key]).digest('hex'), 'mp3')}`
      if (said.files[lang]?.[key] !== file || !existsSync(at(`public${file}`))) wrong.push(`${lang} ${key} is read out in old words, or not at all. Run: npm run page-voice`)
    }
  }
}
const newest = (dir: string) => Math.max(...readdirSync(at(dir), { recursive: true, encoding: 'utf8' }).map((f) => statSync(at(`${dir}${f}`)).mtimeMs))
if (!existsSync(at('dist/'))) wrong.push('There is no build. Run: npm run build')
else {
  if (Math.max(...['src/', 'shared/', 'worker/', 'public/'].map(newest)) > newest('dist/')) wrong.push('The build is older than the code. Run: npm run build')
  for (const f of readdirSync(at('dist/'), { recursive: true, encoding: 'utf8' })) {
    const path = at(`dist/${f}`)
    if (/(^|\/)\.(env|dev\.vars)/.test(f)) wrong.push(`dist/${f} must not be shipped.`)
    if (!statSync(path).isFile()) continue
    const text = readFileSync(path, 'latin1')
    for (const [name, value] of secrets()) if (text.includes(value)) wrong.push(`dist/${f} contains ${name}.`)
  }
}
if (wrong.length) {
  console.log(wrong.map((w) => `STOP  ${w}`).join('\n'))
  process.exit(1)
}
console.log('Ready to release.')
