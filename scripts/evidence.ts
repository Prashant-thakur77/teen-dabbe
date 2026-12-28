// Counts every published figure again from the saved rows. Makes no calls.
import { readFileSync, writeFileSync } from 'node:fs'
import { ACTED, readActed } from '../shared/acted.ts'
import { LASTING, LASTING_HELD, LASTING_WHISPER, readLasting } from '../shared/lasting.ts'
import { goOrNoGo, share, wilson, type Tally } from '../shared/count.ts'
import { ASK, ELEVEN, FIT, GUARD, LISTENING, readControls, readEleven, readPanel, SILENT, WORDS } from '../shared/evidence.ts'
import { CARRY, CARRY_BEFORE, CARRY_FIRST, CARRY_FIRST_MARKS, DARK_ROWS, readCarried, readTold, TOLD_ROWS } from '../shared/carried.ts'
import { BACKS, readBacks } from '../shared/backs.ts'
import { RANGES, readRanges } from '../shared/read-ranges.ts'
import { saveMisses } from './misses.ts'
import { at, saveWhere } from './where.ts'

saveMisses()
saveWhere()
// The line numbers above are read by this file, so it is loaded after them.
const { DOCUMENTS, fill } = await import('../shared/claims.ts')
for (const d of DOCUMENTS) writeFileSync(at(d), fill(readFileSync(at(d), 'utf8')))

const show = (t: Tally) => {
  const { low, high } = wilson(t.right, t.total)
  return `${t.right} of ${t.total} (${(share(t) * 100).toFixed(0)}%, probably ${(low * 100).toFixed(0)}% to ${(high * 100).toFixed(0)}%)`
}
const head = (title: string, ran: string | null) => console.log(`\n${title}  ${ran ? `run on ${ran}` : 'NOT RUN YET'}`)

const p = readPanel(LISTENING.rows)
head('Listening test: the first ten finished listeners decide', LISTENING.ran)
if (p.listeners > 0) {
  console.log(`  Listeners who finished        ${p.listeners}`)
  console.log(`  Performed voice, first ten    ${show(p.deciding.latest)}`)
  console.log(`  Plain voice, first ten        ${show(p.deciding.flat)}`)
  console.log(`  The same without laughing     ${show(p.deciding.noLaugh.latest)}, plain ${show(p.deciding.noLaugh.flat)}`)
  console.log(`  Verdict                       ${goOrNoGo(p.deciding.latest, p.deciding.flat)}${p.deciding.dropped.length ? `, drop ${p.deciding.dropped.join(' and ')}` : ''}`)
  for (const f of p.heard.byFace) console.log(`  ${f.face.padEnd(9)} performed ${show(f.latest)}, plain ${show(f.flat)}`)
}
const c = readControls()
head('Words lost, added or perhaps changed in the sample clips', WORDS.ran)
if (c.words) console.log(`  First take ${c.words.firstTake} of ${c.words.clips} clips, after listening back ${c.words.kept} of ${c.words.clips}`)
head('Three lines in eleven languages, first takes', ELEVEN.ran)
const e = readEleven()
if (e) {
  console.log(`  Every word came back, performed  ${show(e.latest)}\n  The same lines read plainly      ${show(e.flat)}`)
  console.log(`  ${e.byLang.map((l) => `${l.lang} ${l.latest.right}/${l.latest.total}`).join(', ')}`)
}
head('"10-12 friends", read digit by digit', RANGES.ran)
const g = readRanges()
if (RANGES.ran) console.log(`  With the dash        ${show(g.dash)}\n  With the word "to"   ${show(g.word)}`)
head('The feeling, by the sound alone, in a language the rule had not heard', ACTED.ran)
const a = readActed()
if (a) console.log(`  All four faces     ${show(a.all)}\n  Without laughing   ${show(a.noLaugh)}\n  ${a.byFace.map((f) => `${f.face} ${f.named.right}/${f.named.total}`).join(', ')}`)
for (const [name, set] of [['first nine lines', LASTING], ['nine lines kept back', LASTING_HELD], ['eighteen whispered lines', LASTING_WHISPER]] as const) {
  head(`The feeling in each third of a long line, ${name}`, set.ran)
  for (const l of readLasting(set.rows) ?? []) console.log(`  Asked for ${{ once: 'once            ', each: 'in each sentence', apart: 'part by part    ' }[l.ask]}  ${l.named.map((x) => `${x.right}/${x.total}`).join(', ')}, every word in ${l.whole.right}/${l.whole.total}`)
}
head('Recordings with no speech', SILENT.ran)
if (c.silent) console.log(`  Stayed silent: ${c.silent.silent} of ${c.silent.clips}`)
head('Translation guard, held-out half', GUARD.ran)
if (c.guard) console.log(`  Good let through ${show(c.guard.good)}\n  Spoiled stopped  ${show(c.guard.spoiled)}`)
head('Real translations of new lines', CARRY.ran)
const x = readCarried()
const y = readCarried(CARRY_FIRST.rows, CARRY_FIRST_MARKS)
if (x) console.log(`  Right ones let through   ${show(x.good)}\n  Wrong ones stopped       ${show(x.spoiled)}\n  Crossed and right        ${show(x.went)}\n  With Mayura alone        ${show(x.alone)}`)
if (y) console.log(`  The first version, other lines: wrong ones stopped ${show(y.spoiled)}, crossed and right ${show(y.went)}\n  English letters in the chat mode  ${show(y.mixed)}, in ours ${y.foreign}`)
for (const [i, r] of CARRY_BEFORE.slice(1).entries()) {
  const b = readCarried(r.rows, r.marks)!
  console.log(`  Run ${i + 2}, other lines: right ones through ${show(b.good)}, wrong ones stopped ${show(b.spoiled)}, crossed and right ${show(b.went)}`)
}
head('Lines carried back for the parent, shown', BACKS.ran)
const k = readBacks()
console.log(`  Sarvam 105B twice        right ones ${show(k.same.right)}, wrong ones ${show(k.same.wrong)}\n  An open model second     right ones ${show(k.other.right)}, wrong ones ${show(k.other.wrong)}`)
head('A child who tells of being hurt', TOLD_ROWS.ran)
const h = readTold()
if (h) console.log(`  Noticed        ${show(h.noticed)}\n  Left alone     ${show(h.left)}`)
const d = readTold(DARK_ROWS.rows)
if (d) console.log(`  Others at home, or no wish to live: noticed ${show(d.noticed)}, left alone ${show(d.left)}`)
head('Lines for a small child, kept back', FIT.ran)
if (c.fit) console.log(`  Play and talk let through ${show(c.fit.play)}\n  Unfit lines stopped       ${show(c.fit.stop)}`)
head('Questions about her story, kept back', ASK.ran)
if (c.ask) {
  console.log(`  Open ones let through    ${show(c.ask.good)}\n  Spoiled ones stopped     ${show(c.ask.spoiled)}`)
  console.log(`  The model's own, for ${c.ask.own.stories} stories: ${c.ask.own.first} at the first try, ${c.ask.own.later} later`)
}
console.log(`\nWritten into ${DOCUMENTS.join(', ')}.`)
