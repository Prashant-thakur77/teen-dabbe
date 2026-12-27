import { cleanLine } from '../shared/line.ts'
import { inHisLetters, LANGUAGES, oneScript } from '../shared/languages.ts'
import { writtenName } from '../shared/sheet.ts'
import { isLang, LIMITS, type Lang, type Note, type Trace } from '../shared/types.ts'
import { readMessageBack } from './dubhashi.ts'
import { Say } from './errors.ts'
import { compareTranslation } from './pehredaar.ts'
import { isEmpty } from './quiet.ts'
import { dictate, readHandwriting, SarvamError, type Page, type Recording, type Transport } from './sarvam.ts'

/** Munshi, who reads letters aloud for the street. He reads what a grown-up wrote on the paper sheet. */
export async function munshiReads(t: Transport, files: Page[], lang: Lang): Promise<{ lines: string[]; trace: Trace[] }> {
  const start = Date.now()
  let read: Record<string, string>
  try {
    read = await readHandwriting(t, files, lang)
  } catch (e) {
    if (!(e instanceof SarvamError)) throw e
    if ([401, 402, 403].includes(e.status)) throw new Say('voice_off', 'Munshi is away today. Type the lines. Your drawings stay.')
    throw new Say('voice_busy', 'Munshi could not read it this time. Type the lines, or try again.', true)
  }
  const lines = [0, 1, 2].map((i) => cleanLine(read[writtenName(i)] ?? '', lang).line)
  const found = lines.filter(Boolean).length
  return {
    lines,
    trace: [{ who: 'Munshi', product: 'Document AI', did: 'read the handwriting', ms: Date.now() - start, result: `${found} of ${files.length} lines read` }],
  }
}

const ABOUT = 'A parent speaks a short message to a grandparent. It goes with a comic that the small child of the family drew.'
const inTheir = (name: string): string =>
  `Write the whole message in ${name}, in the letters of ${name}, the way a grown-up son or daughter writes to an elder of the family.
Say only what the speaker finally meant: the same people, days and numbers. Leave out what the speaker took back.
If the speaker greets somebody or calls them by a name, keep that. Add no greeting, no name and no news of your own. Return the message alone.`

/** One message on one page, without what no letter needs. */
const tidy = (text: string): string => text.replace(/[\u0000-\u0009\u000B-\u001F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, LIMITS.note)

/** He also writes letters for people. A parent says a few words to go with the comic, and he writes them down in the language of the one who gets it. Nothing of it is kept. */
export async function munshiWrites(t: Transport, sound: Recording, to: Lang): Promise<Note & { trace: Trace[] }> {
  const start = Date.now()
  if (isEmpty(sound.bytes)) return { said: '', theirs: '', trace: [{ who: 'Munshi', product: 'our own code', did: 'measured how loud it is', ms: Date.now() - start, result: 'nobody spoke' }] }
  let got: Awaited<ReturnType<typeof dictate>>
  try {
    got = await dictate(t, sound, ABOUT, inTheir(LANGUAGES[to].english))
  } catch (e) {
    if (!(e instanceof SarvamError)) throw e
    if ([401, 402, 403].includes(e.status)) throw new Say('voice_off', 'Munshi is away today. The link works without a message.')
    if ([400, 413, 422].includes(e.status)) throw new Say('too_big', 'Munshi could not use that recording. Twenty seconds is the most.')
    throw new Say('voice_busy', 'Munshi could not write it down this time. Try again.', true)
  }
  const said = tidy(got.text)
  const trace: Trace[] = [{ who: 'Munshi', product: 'Dictate', did: 'wrote the message, without the slips', ms: Date.now() - start, result: said ? 'written' : 'no words' }]
  // Odia has another name there than everywhere else.
  const from = got.heardIn === 'or-IN' ? 'od-IN' : got.heardIn
  if (!said || from === to) return { said, theirs: said, trace }
  const theirs = oneScript(tidy(got.there), to)
  if (!theirs || !isLang(from) || !inHisLetters(theirs, said, to)) return { said, theirs: '', trace }
  // The same rule as for a line of the comic: in doubt, it stays in her own words.
  const asked = Date.now()
  const { passed, doubt } = await compareTranslation(t, said, from, theirs, to).catch(() => ({ passed: false, doubt: null }))
  trace.push({ who: 'Pehredaar', product: 'Sarvam Prism', did: 'compared it with what was said', ms: Date.now() - asked, result: doubt === null ? 'no answer' : passed ? 'the same' : 'in doubt, so it stays as it was said' })
  if (!passed) return { said, theirs: '', trace }
  // The parent sends it, and may not be able to read it.
  const again = Date.now()
  const back = await readMessageBack(t, theirs, to, from, said)
  trace.push({ who: 'Dubhashi', product: 'Sarvam 105B', did: 'read it back for the one who sends it', ms: Date.now() - again, result: back ?? 'not sure enough to show' })
  return { said, theirs, from, ...(back ? { back } : {}), trace }
}
