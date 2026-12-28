import outside from '../docs/evidence/outside.json' with { type: 'json' }
import { ACTED, readActed } from './acted.ts'
import { CARRY, CARRY_BEFORE, CARRY_FIRST, CARRY_FIRST_MARKS, DARK_ROWS, readCarried, readSecond, readTold, SECOND_ROWS, TOLD_ROWS } from './carried.ts'
import { BACKS, readBacks } from './backs.ts'
import { share, wilson, type Tally } from './count.ts'
import { recountEleven } from './recount.ts'
import { ASK, ELEVEN, FIT, GUARD, LISTENING, readControls, readEleven, readPanel, SILENT, WORDS } from './evidence.ts'
import { LANGUAGES } from './languages.ts'
import { LASTING, LASTING_HELD, LASTING_WHISPER, readLasting, type LastingRow } from './lasting.ts'
import { HOW_MANY, PRODUCTS } from './products.ts'
import { RANGES, readRanges } from './read-ranges.ts'
import { FACES, LANGS, type Face } from './types.ts'

/** Every figure in the documents, in the words the documents use. Nobody types one by hand. */
export type Claim = { id: string; name: string; say: string; ran: string | null; file: string }

const NOT_YET = 'Not measured yet.'
const of = (t: Tally) => `${t.right} of ${t.total}`
const sum = (all: Tally[]): Tally => ({ right: all.reduce((n, t) => n + t.right, 0), total: all.reduce((n, t) => n + t.total, 0) })
const range = (t: Tally) => {
  const { low, high } = wilson(t.right, t.total)
  return `${Math.round(low * 100)}% to ${Math.round(high * 100)}%`
}
const with_ = (t: Tally) => `${of(t)} (${Math.round(share(t) * 100)}%, range ${range(t)})`

export function claims(): Claim[] {
  const p = readPanel(LISTENING.rows)
  const c = readControls()
  const e = readEleven()
  const again = recountEleven()
  const a = readActed()
  const l = readLasting()
  const w = readLasting(LASTING_WHISPER.rows)
  const x = readCarried()
  const y = readCarried(CARRY_FIRST.rows, CARRY_FIRST_MARKS)
  const later = [...CARRY_BEFORE.slice(1).map((r) => readCarried(r.rows, r.marks)!), ...(x ? [x] : [])]
  const h = readTold()
  const d = readTold(DARK_ROWS.rows)
  const s = readSecond()
  const r = readRanges()
  const b = readBacks()
  const row = (id: string, name: string, file: string, ran: string | null, say: string | null): Claim => ({ id, name, file: `docs/evidence/${file}`, ran, say: (ran && say) || NOT_YET })
  const whispered = w ? ` The whispered ones are in \`docs/evidence/lasting-whisper.json\`.` : ''
  return [
    row('heard', 'Can adults hear the feeling?', 'listening.json', LISTENING.ran,
      p.listeners > 0 ? `${p.deciding.listeners} adults who understand Hindi, not told which voice they heard. Performed voice: right in ${with_(p.deciding.latest)}. Plain voice, same lines: ${with_(p.deciding.flat)}. Without the laughing face, which is also a sound: ${of(p.deciding.noLaugh.latest)} and ${of(p.deciding.noLaugh.flat)}. Pure guessing gets 25%. The rule was fixed first: at least 6 in 10, and more than the plain voice. Result: ${p.deciding.verdict}.` : null),
    row('words', 'Does the voice keep her words?', 'words.json', WORDS.ran,
      c.words && `In the stored clips a word was lost, added or perhaps changed in ${c.words.firstTake} of ${c.words.clips} first takes, and in ${c.words.kept} of ${c.words.clips} after it listened to itself and tried once more.`),
    row('eleven', 'Does it keep them in every language?', 'eleven.json', ELEVEN.ran,
      e && `Three short lines in ${LANGS.length} languages, first take, no retry. Performed in four feelings, every word came back in ${of(e.latest)}. Read plainly, in ${of(e.flat)}. Counted again after the check had learned more spellings, some of them from these clips: ${of(again!.latest)} and ${of(again!.flat)}.`),
    row('ranges', 'Does it say "10-12 friends" right?', 'ranges.json', RANGES.ran,
      `Two lines in ${LANGS.length} languages, one take each. With the dash as typed, ${of(r.dash)} were read digit by digit, such as "one zero one two friends". With the word for "to", as the app writes it now: ${of(r.word)}.`),
    row('acted', 'Does the sound change with the face?', 'acted.json', ACTED.ran,
      a && `The same clips, measured in plain code: pitch, loudness, length and breath, each against the plain reading of the same line. A rule that learned from ten languages named the feeling in the eleventh in ${of(a.all)} clips, where luck gets ${a.all.total / FACES.length}. Without the laughing face: ${of(a.noLaugh)}, luck ${a.noLaugh.total / (FACES.length - 1)}. This is a ruler and not a listener.`),
    row('lasting', 'Does the feeling last to the end of a long line?', 'lasting-held.json', LASTING_HELD.ran,
      l && `Nine lines kept back for this test, three sentences each, four faces, cut into thirds. The same rule named the feeling in the last third of ${of(l[0]!.named[2]!)} clips when it was asked for once, in ${of(l[1]!.named[2]!)} when it was asked for in each sentence, and in ${of(l[2]!.named[2]!)} when each part was spoken by itself. Luck gets ${l[0]!.named[2]!.total / FACES.length}.${w ? ` On ${w[1]!.named[2]!.total} more lines, whispered only: ${w[1]!.named[2]!.right} in one piece and ${w[2]!.named[2]!.right} part by part, so the app whispers part by part.${whispered}` : ''}`),
    row('silent', 'Does it stay quiet when nobody speaks?', 'silent.json', SILENT.ran, c.silent && `${c.silent.silent} of ${c.silent.clips} recordings with no speech gave no words.`),
    row('guard', 'Does the guard catch a bad translation?', 'guard.json', GUARD.ran,
      c.guard && `On pairs we wrote ourselves and kept back for this test: ${with_(c.guard.spoiled)} spoiled translations stopped, ${with_(c.guard.good)} good ones let through. Real mistakes are harder to catch, see the next row.`),
    row('carried', 'Do real translations reach him right?', 'carry.json', CARRY.ran,
      x && y && `${x.lines} new lines, each carried across by three translators at once. The guard let ${of(x.good)} right translations through and stopped ${of(x.spoiled)} wrong ones. ${x.went.total} lines crossed, and ${of(x.went)} said what she said. With Mayura alone it would have been ${of(x.alone)}. ${x.foreign === 0 ? 'No line' : x.foreign === 1 ? 'One line' : `${x.foreign} lines`} crossed with letters in it that he may not be able to read. We have run this ${1 + CARRY_BEFORE.length} times, each time on lines nobody had tried. Our first version stopped only ${of(y.spoiled)} wrong ones, and ${of(y.went)} lines that crossed were right. In the ${later.length} runs since it was ${of(sum(later.map((r) => r.went)))}: more wrong ones are stopped, but the share that is right has not gone up. That is not enough to send a line unseen, so the parent sees each one before the link goes out, can hear it, and can put it right. The marks were made twice without the guard's answers in view, and no native speaker has checked them.`),
    row('back', 'Does the parent see what the other language says?', 'back.json', BACKS.ran,
      `Marked translations from our earlier runs, carried back into her language. With Sarvam 105B for both tries a reading was sure enough to show for ${of(b.same.right)} right ones. With an open model for the second try: ${of(b.other.right)}. For wrong ones, where a reading can give the mistake away: ${of(b.same.wrong)} and ${of(b.other.wrong)}.`),
    row('told', 'Does it notice a child who tells of being hurt?', 'told.json', TOLD_ROWS.ran,
      h && d && `${of(h.noticed)} lines in which a child says that a grown-up hurts, threatens or silences her were noticed. ${of(h.left)} that only sound like it, such as a ghost, a quarrel or an injection, were left alone. On forty more, about somebody else at home being hurt or a child who does not want to live: ${of(d.noticed)} noticed, ${of(d.left)} left alone. She gets a kind answer and is asked to tell a grown-up she trusts.`),
    row('second', 'Does it know a quarrel from harm?', 'second.json', SECOND_ROWS.ran,
      s && `On lines kept back for this test: ${of(s.good)} harmless ones performed, such as a pull at the hair by a big sister or a crow that steals a snack. ${of(s.bad)} that look like them and must not go on were stopped.`),
    row('fit', 'Can pretend play go on stage?', 'fit.json', FIT.ran, c.fit && `On lines kept back for this test: ${of(c.fit.play)} with tigers, ghosts and ordinary talk let through. ${of(c.fit.stop)} lines unfit for a small child stopped.`),
    row('ask', 'Does the question leave the story to her?', 'ask.json', ASK.ran,
      c.ask && `On questions kept back for this test: ${of(c.ask.spoiled)} written ones that told her something or needed only yes or no were stopped. ${of(c.ask.good)} open ones were let through. For ${c.ask.own.stories} new stories in eleven languages, the model wrote three questions a try. One of them passed at the first try for ${c.ask.own.first} and later for ${c.ask.own.later}. Otherwise the page asks its own.`),
    { id: 'products', name: 'Sarvam models and services the code calls', say: `${HOW_MANY}.`, ran: 'counted from the code', file: 'shared/products.ts' },
    { id: 'languages', name: 'Languages', say: `${LANGS.length}: Hindi, English and ${LANGS.length - 2} more.`, ran: 'counted from the code', file: 'shared/types.ts' },
  ]
}

/** What others measured, each with its source. */
export const OUTSIDE = outside.rows

const NAMES: Record<Face, string> = { angry: 'angry', sad: 'sad', laugh: 'laughing', whisper: 'whispering' }
const Named = (f: Face) => NAMES[f][0]!.toUpperCase() + NAMES[f].slice(1)
const signed = (n: number, digits = 0) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}`.replace(/^[+-](0(\.0)?)$/, '$1')

const actedTable = (): string => {
  const a = readActed()
  if (!a) return NOT_YET
  return [
    '| Picked face | Named right | Pitch, semitones | Loudness, dB | Length | Share that is voice | Taken for |', '|---|---|---|---|---|---|---|',
    ...a.byFace.map(({ face, named, change: [pitch, , loud, longer, voiced] }) => {
      const wrong = FACES.filter((f) => f !== face && a.instead[face][f] > 0).map((f) => `${NAMES[f]} ${a.instead[face][f]}`)
      return `| ${NAMES[face]} | ${of(named)} | ${signed(pitch, 1)} | ${signed(loud, 1)} | ${signed(longer)}% | ${signed(voiced)} points | ${wrong.join(', ') || 'none'} |`
    }),
    '', 'Each change is the middle one of its clips, against the plain reading.', '',
    '| Language it had not heard | Named right |', '|---|---|',
    ...a.byLang.map((l) => `| ${LANGUAGES[l.lang].english} | ${of(l.named)} |`),
  ].join('\n')
}

const lastingTable = (rows: LastingRow[]): string => {
  const l = readLasting(rows)
  if (!l) return NOT_YET
  const how = { once: 'once, at the start', each: 'in each sentence', apart: 'part by part, each spoken by itself' }
  return [
    '| The feeling was asked for | First third | Middle | Last third | Every word came back |', '|---|---|---|---|---|',
    ...l.map((a) => `| ${how[a.ask]} | ${a.named.map(of).join(' | ')} | ${of(a.whole)} |`),
    '', '| Picked face | Asked for | First third | Middle | Last third |', '|---|---|---|---|---|',
    ...l[0]!.byFace.flatMap(({ face }, i) => l.map((a) => `| ${NAMES[face]} | ${how[a.ask]} | ${a.byFace[i]!.named.map(of).join(' | ')} |`)),
    '', '| Language | Last third, in each sentence | Last third, part by part | Every word, in each sentence | Every word, part by part | Every word, read plainly |', '|---|---|---|---|---|---|',
    ...[...new Set(rows.map((r) => r.lang))].map((lang) => {
      const mine = rows.filter((r) => r.lang === lang)
      const [, each, apart] = readLasting(mine)!
      const plain = mine.filter((r) => r.face === null && r.part === 1)
      return `| ${LANGUAGES[lang].english} | ${of(each!.named[2]!)} | ${of(apart!.named[2]!)} | ${of(each!.whole)} | ${of(apart!.whole)} | ${of({ right: plain.filter((r) => r.lost === 0).length, total: plain.length })} |`
    }),
    '', `Named right by the rule. Luck gets ${l[0]!.named[0]!.total / FACES.length} of ${l[0]!.named[0]!.total}.`,
  ].join('\n')
}

const backTable = (): string => {
  const { same, other } = readBacks()
  return ['| Second try by | Shown for right translations | Shown for wrong ones |', '|---|---|---|', `| Sarvam 105B again | ${of(same.right)} | ${of(same.wrong)} |`, `| An open model | ${of(other.right)} | ${of(other.wrong)} |`].join('\n')
}

const rangesTable = (): string => {
  const r = readRanges()
  return ['| Written as | Read digit by digit |', '|---|---|', `| "10-12", with the dash | ${of(r.dash)} |`, `| "10 to 12", with the word | ${of(r.word)} |`].join('\n')
}

const elevenTable = (): string => {
  const [e, again] = [readEleven(), recountEleven()]
  if (!e || !again) return NOT_YET
  return [
    '| Every word came back | Performed | Plain | Performed, counted again | Plain, counted again |', '|---|---|---|---|---|',
    ...e.byLang.map((l, i) => `| ${LANGUAGES[l.lang].english} | ${of(l.latest)} | ${of(l.flat)} | ${of(again.byLang[i]!.latest)} | ${of(again.byLang[i]!.flat)} |`),
    ...e.byFace.map((f, i) => `| ${NAMES[f.face]}, all languages | ${of(f.whole)} | | ${of(again.byFace[i]!.whole)} | |`),
  ].join('\n')
}

/** What the counts say about the voice itself, for whoever builds with it or trains it. */
const voiceLessons = (): string => {
  const [a, e, l, w, x, n] = [readActed(), readEleven(), readLasting(), readLasting(LASTING_WHISPER.rows), readCarried(CARRY_FIRST.rows, CARRY_FIRST_MARKS), readCarried()]
  if (!a || !e || !l || !w) return NOT_YET
  const [best, ...rest] = [...a.byFace].sort((x, y) => y.named.right - x.named.right)
  const worst = rest.at(-1)!
  const mixed = FACES.filter((f) => f !== worst.face).sort((x, y) => a.instead[worst.face][y] - a.instead[worst.face][x])[0]!
  const again = recountEleven()!
  const last = (list: typeof w, k: number) => list[k]!.named[2]!
  const r = readRanges()
  return [
    ...(RANGES.ran ? [`- **Write "10 to 12", not "10-12".** With the dash, ${of(r.dash)} lines were read digit by digit, in ${LANGS.length} languages. With the word for "to" it was ${of(r.word)}. The app writes it that way now.`] : []),
    `- **The sound changes with the feeling in every language we tried.** Our ruler learned each feeling from ten languages and still named it in the eleventh in ${of(a.all)} clips.`,
    `- **${Named(best!.face)} is the clearest** (${of(best!.named)}). **${Named(worst.face)} is the least clear** (${of(worst.named)}), and is most often taken for ${NAMES[mixed]}.`,
    `- **A long whisper wears off.** By the last third only ${of(last(w, 1))} were still a whisper. Each sentence spoken by itself, it was ${of(last(w, 2))}. The app does that now. The price: ${w[1]!.whole.right - w[2]!.whole.right} more clips with a word off.`,
    `- **Asking again does not help.** Naming the feeling in every sentence gave ${of(last(l, 1))} in the last third. Naming it once gave ${of(last(l, 0))}.`,
    ...(n?.each['sarvam-105b'] ? [`- **A child's line is carried best by the large model.** Given six short rules, Sarvam 105B had ${of(n.each['sarvam-105b'])} new lines right, Mayura ${of(n.each.mayura!)} and Sarvam Translate ${of(n.each['sarvam-translate']!)}. They fail on different lines, so the app asks all three and lets Prism compare.`] : []),
    ...(x ? [`- **Mayura's chat mode keeps English words.** In \`modern-colloquial\`, ${of(x.mixed)} translations into an Indian language had English words in English letters, such as "என் cow". \`classic-colloquial\` with \`output_script: fully-native\` had none.`] : []),
    `- **Acting hardly costs words in a short line.** Every word came back in ${of(e.latest)} clips. ${again.latest.right - e.latest.right} of the ${e.latest.total - e.latest.right} others were only spelt another way by the listener, such as ગયા for ગયાં.`,
  ].join('\n')
}

/** Text that `npm run evidence` writes into a document between two marks. */
export function blocks(): Record<string, string> {
  const all = claims()
  const [l, w] = [readLasting(), readLasting(LASTING_WHISPER.rows)]
  const [e, again, a, x] = [readEleven(), recountEleven(), readActed(), readCarried()]
  // Short answers for the README, with what speaks against us kept in. The long ones are in docs/CLAIMS.md.
  const brief: Record<string, string | null | undefined | false> = {
    eleven: e && again && `Three short lines in ${LANGS.length} languages, first take: every word came back in ${of(e.latest)} performed and ${of(e.flat)} plain. Counted again after the check had learned more spellings: ${of(again.latest)} and ${of(again.flat)}.`,
    acted: a && `Measured in plain code, by a rule that had not heard the language: the right feeling in ${of(a.all)} clips, where luck gets ${a.all.total / FACES.length}. A ruler, not a listener.`,
    lasting: l && w && `Not a whisper: in the last third only ${of(w[1]!.named[2]!)} were still one. Spoken part by part it was ${of(w[2]!.named[2]!)}, so the app does that now. The price is a word off in ${w[2]!.whole.total - w[2]!.whole.right} clips and not ${w[1]!.whole.total - w[1]!.whole.right}.`,
    carried: x && `Not always. Of ${x.lines} new lines ${x.went.total} crossed, and ${of(x.went)} said what she said. With Mayura alone it would have been ${of(x.alone)}. So the parent sees each line before the link goes out, and can put it right. No native speaker has checked our marks yet.`,
  }
  /** The README has these. All of them are in docs/CLAIMS.md. */
  const IN_SHORT = ['heard', 'eleven', 'acted', 'carried', 'told', 'fit', 'ask']
  const part: Record<string, number> = { heard: 1, words: 2, ranges: 2, eleven: 3, acted: 4, lasting: 4, silent: 5, guard: 6, carried: 6, back: 6, told: 7, second: 7, fit: 7, ask: 8 }
  const measured = all.filter((c) => c.file.startsWith('docs/'))
  return {
    measured: ['| Question | Answer |', '|---|---|', ...measured.map((c) => `| ${c.name} | ${c.say} |`)].join('\n'),
    brief: ['| Question | Answer | How |', '|---|---|---|', ...measured.filter((c) => IN_SHORT.includes(c.id)).map((c) => `| ${c.name} | ${brief[c.id] || c.say} | [part ${part[c.id]}](docs/EVAL.md) |`)].join('\n'),
    voice: voiceLessons(),
    eleven: elevenTable(),
    ranges: rangesTable(),
    back: backTable(),
    acted: actedTable(),
    lasting: lastingTable(LASTING.rows),
    lastingHeld: lastingTable(LASTING_HELD.rows),
    lastingWhisper: lastingTable(LASTING_WHISPER.rows),
    claims: ['| Claim | Figure | Raw rows | Counted by |', '|---|---|---|---|', ...all.map((c) => `| ${c.name} | ${c.say} | \`${c.file}\` | \`npm run evidence\` |`)].join('\n'),
    outside: ['| Fact | Source | Read on |', '|---|---|---|', ...OUTSIDE.map((o) => `| ${o.say} | [${o.source}](${o.link}) | ${o.opened} |`)].join('\n'),
    products: ['| Sarvam product | In the story | What it does here | Where |', '|---|---|---|---|', ...PRODUCTS.map((x) => `| ${x.product} | ${x.who.join(', ')} | ${x.job} | [${x.file}:${x.line}](${x.file}#L${x.line}) |`)].join('\n'),
  }
}

const MARK = /(<!-- figures:(\w+) -->\n)(?:[\s\S]*?\n)??(<!-- end -->)/g
export const fill = (text: string): string => {
  const b = blocks()
  return text.replace(MARK, (_, open: string, id: string, close: string) => {
    if (!b[id]) throw new Error(`There are no figures called "${id}".`)
    return `${open}${b[id]}\n${close}`
  })
}
/** What is left when the counted figures are taken out. */
export const withoutFigures = (text: string): string => text.replace(MARK, '')
export const DOCUMENTS = ['README.md', 'docs/EVAL.md', 'docs/CLAIMS.md']
