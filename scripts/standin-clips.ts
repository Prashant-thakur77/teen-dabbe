// Makes stand-in sounds for every stored clip, so the pages can be built and tested without a key.
// Each list is marked `standin: true`, and a release refuses to go out with one.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { AND_THEN, andThenClip, FITTING, FOOT_ASKS, HOME, HOME_FOUR, NEUTRAL } from '../shared/lines.ts'
import { mumble, readMumble } from '../shared/mumble.ts'
import { SAID, saidName, type SaidList } from '../shared/page-voice.ts'
import { THREES, threeClip } from '../shared/threes.ts'
import { FACES, VOICES, type Beat } from '../shared/types.ts'
import { BOARD, MANGO_AS, NEW_IN_MANGO } from '../shared/voices.ts'
import { beatsOf } from '../shared/words.ts'
import { pageText } from './texts.ts'

const root = new URL('..', import.meta.url)
const at = (path: string) => new URL(path, root)

const now = JSON.parse(readFileSync(at('shared/home-clips.json'), 'utf8')) as { standin: boolean }
if (!now.standin) {
  console.log('The real clips are in place. Nothing to do.')
  process.exit(0)
}
if (process.argv.includes('--if-missing')) {
  const { files } = JSON.parse(readFileSync(at('shared/home-clips.json'), 'utf8')) as { files: Record<string, string> }
  const all = Object.values(files)
  if (files['then-sad'] && existsSync(at('public/say/list.json')) && all.every((f) => existsSync(at(`public${f}`)))) process.exit(0)
}

for (const dir of ['public/sample/home/', 'public/sample/c/']) {
  rmSync(at(dir), { recursive: true, force: true })
  mkdirSync(at(dir), { recursive: true })
}

const files: Record<string, string> = {}
const beats: Record<string, Beat[] | undefined> = {}
const home = (id: string, words: string, face: Parameters<typeof mumble>[1]) => {
  const sound = mumble(words, face)
  writeFileSync(at(`public/sample/home/${id}.wav`), sound)
  beats[id] = beatsOf(words, readMumble(sound)!.words)
  files[id] = `/sample/home/${id}.wav`
}
for (const b of [...HOME, HOME_FOUR]) home(b.id, b.line, b.face)
for (const b of HOME) {
  home(`${b.id}-en`, b.english, b.face)
  home(`${b.id}-ta`, b.tamil, b.face)
}
home('h4-ta', HOME_FOUR.tamil, HOME_FOUR.face)
for (const face of FACES) home(`n1-${face}`, NEUTRAL[0]!.line, face)
home('n1-plain', NEUTRAL[0]!.line, 'flat')
for (const b of BOARD.slice(1)) for (const face of FACES) home(`${b.id}-${face}`, b.line, face)
for (const m of NEW_IN_MANGO) home(m.id, m.line, MANGO_AS.face)
for (const t of THREES) home(threeClip(t.id), t.word, 'flat')
for (const face of FACES) home(andThenClip(face), AND_THEN.line, face)
for (const [who, a] of Object.entries(FOOT_ASKS)) home(`foot-${who}`, a.line, a.face)
for (const v of VOICES) home(`v-${v}`, 'एक दो तीन', 'flat')
writeFileSync(at('shared/home-clips.json'), JSON.stringify({ standin: true, files, beats }) + '\n')

const counted = [
  ...FITTING.flatMap((l) => (['latest', 'flat'] as const).map((arm) => ({ line: l.id, set: 'fitting', face: l.face, voice: l.voice, arm, words: l.line }))),
  ...NEUTRAL.flatMap((l) => FACES.map((face) => ({ line: l.id, set: 'neutral', face, voice: l.voice, arm: 'latest' as const, words: l.line }))),
].map(({ words, ...c }) => {
  const sound = mumble(words, c.arm === 'flat' ? 'flat' : c.face)
  const file = `${createHash('sha256').update(sound).update(JSON.stringify(c)).digest('hex').slice(0, 16)}.wav`
  writeFileSync(at(`public/sample/c/${file}`), sound)
  return { ...c, file, standin: true }
})
writeFileSync(at('worker/clips.json'), JSON.stringify(counted, null, 1) + '\n')

// The questions the pages read out. Real ones replace this folder, and with it the rule that keeps stand-ins out of git.
if (!existsSync(at('public/say/list.json')) || (JSON.parse(readFileSync(at('public/say/list.json'), 'utf8')) as SaidList).standin) {
  rmSync(at('public/say/'), { recursive: true, force: true })
  const said: SaidList = { standin: true, files: {} }
  for (const [lang, text] of pageText) {
    mkdirSync(at(`public/say/${lang}/`), { recursive: true })
    said.files[lang] = Object.fromEntries(SAID.map((key) => {
      const file = `/say/${lang}/${saidName(key, createHash('sha256').update(text[key]).digest('hex'), 'wav')}`
      writeFileSync(at(`public${file}`), mumble(text[key], 'flat'))
      return [key, file]
    }))
  }
  writeFileSync(at('public/say/list.json'), JSON.stringify(said) + '\n')
  writeFileSync(at('public/say/.gitignore'), '*\n')
}
console.log(`Stand-in sounds: ${Object.keys(files).length} for the pages, ${counted.length} for the ear game.`)
