// The clips of the ear game on the Play page: the performed lines of `eleven.ts` in which every word was heard, saved as Sarvam sent them.
// Every call is one that `eleven.ts` has made before, so with its saved replies in place this costs nothing.
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { CAST } from '../shared/cast.ts'
import { isWhole, type ElevenRow } from '../shared/evidence.ts'
import { withFeeling } from '../shared/line.ts'
import type { PlayLine } from '../shared/play.ts'
import { speakLatest } from '../worker/sarvam.ts'
import { at, latestModel, studio } from './studio.ts'

if (!latestModel) {
  console.error('EXPRESSIVE_TTS_MODEL is empty in .env, so there is no performed voice to save.')
  process.exit(1)
}
const t = studio()
const { rows } = JSON.parse(readFileSync(at('docs/evidence/eleven.json'), 'utf8')) as { rows: ElevenRow[] }
const dir = 'public/sample/play/'
mkdirSync(at(dir), { recursive: true })

const lines = new Map<string, PlayLine>()
for (const r of rows) {
  if (!r.face || !isWhole(r)) continue
  const sound = await speakLatest(t, latestModel, withFeeling(r.line, r.face), r.lang, CAST[r.voice].speaker)
  const bytes = Buffer.from(sound.b64, 'base64')
  const file = `${r.lang.slice(0, 2)}-${r.n}-${r.face}.${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.${sound.mime === 'audio/wav' ? 'wav' : 'mp3'}`
  writeFileSync(at(dir + file), bytes)
  const key = `${r.lang}-${r.n}`
  const line = lines.get(key) ?? { lang: r.lang, n: r.n, voice: r.voice, line: r.line, files: {} }
  line.files[r.face] = file
  lines.set(key, line)
}
const all = [...lines.values()]
const used = new Set(all.flatMap((l) => Object.values(l.files)))
for (const f of readdirSync(at(dir))) if (!used.has(f)) rmSync(at(dir + f))
writeFileSync(at('shared/play-clips.json'), `[\n${all.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`)
console.log(`${used.size} clips of ${all.length} lines.`)
