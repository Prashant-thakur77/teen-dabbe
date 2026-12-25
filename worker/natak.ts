import { CAST, PLAIN_MOOD } from '../shared/cast.ts'
import { withFeeling } from '../shared/line.ts'
import type { Beat, Face, Lang, Take, Trace, VoiceId, WordCheck } from '../shared/types.ts'
import { beatsOf, compareWords, toWords } from '../shared/words.ts'
import { Say } from './errors.ts'
import { hear, SarvamError, speakLatest, speakPlain, type Spoken, type Transport } from './sarvam.ts'
import { sealTake } from './seal.ts'

/** Natak, the performer. One line, one face. Listens back to every take before anyone hears it. */

export type Performance = { line: string; lang: Lang; face: Face; voice: VoiceId; plain?: boolean }
export type Stage = { transport: Transport; latestModel?: string; secret: string }

const CLOSED_FOR = 30 * 60_000
/** Busy or too slow. The next box should not have to wait for the same silence. */
const RESTS_FOR = 2 * 60_000
let closedUntil = 0
/** A line the latest voice can always take, if this account may use it at all. */
const EASY = 'नमस्ते।'
export const latestIsOpen = (model?: string): boolean => !!model && Date.now() >= closedUntil
export const reopen = (): void => void (closedUntil = 0)

/** A word that only nearly matches breaks a tie, and never costs another take. */
const faults = (c: WordCheck, spoken: Spoken) => c.missing.length + c.added.length + (feelingWasChanged(spoken) ? 1 : 0) + (c.near?.length ?? 0) / 100
/** Sarvam warns when it swapped a feeling for another one. */
const feelingWasChanged = (s: Spoken) => s.warnings.some((w) => /tag/i.test(w))

export async function natakPerforms(stage: Stage, p: Performance): Promise<{ take: Take; trace: Trace[] }> {
  const trace: Trace[] = []
  const speaker = CAST[p.voice].speaker
  let arm: Take['arm'] = !p.plain && latestIsOpen(stage.latestModel) ? 'latest' : 'plain-mood'

  const speak = async (): Promise<Spoken> => {
    if (arm === 'latest') {
      const t0 = Date.now()
      try {
        return await speakLatest(stage.transport, stage.latestModel!, withFeeling(p.line, p.face), p.lang, speaker)
      } catch (e) {
        // Whatever the latest voice cannot do, the plainer one does, and the page says which of them she hears.
        // Only an empty account or a wrong key stops both.
        if (!(e instanceof SarvamError) || e.status === 401 || e.status === 402) throw e
        // A refusal can mean that the voice is not open for this account, or only that it will not say this line.
        // One easy line tells them apart, so an odd line never takes the voice away from everybody.
        if (!refused(e)) closedUntil = Date.now() + RESTS_FOR
        else if (await isClosed(stage)) closedUntil = Date.now() + CLOSED_FOR
        trace.push({ who: 'Natak', product: "Sarvam's latest TTS model", did: 'could not perform the line', ms: Date.now() - t0, result: 'the plainer voice takes it' })
        arm = 'plain-mood'
      }
    }
    return speakPlain(stage.transport, p.line, p.lang, speaker, PLAIN_MOOD[p.face])
  }

  const begun = Date.now()
  const { spoken, check, beats, tries } = await bestOfTwo(stage.transport, p, speak, trace, () =>
    arm === 'latest' ? "Sarvam's latest TTS model" : 'Bulbul v4 Flash',
  )
  const take = await sealTake(stage.secret, {
    line: p.line,
    lang: p.lang,
    face: p.face,
    voice: p.voice,
    arm,
    clip: { mime: spoken.mime, b64: spoken.b64 },
    check,
    ...(beats ? { beats } : {}),
    requestId: spoken.requestId,
    takes: tries.length,
    ms: Date.now() - begun,
  })
  return { take, trace }
}

const refused = (e: SarvamError) => e.status >= 400 && e.status < 500 && e.status !== 429

async function isClosed(stage: Stage): Promise<boolean> {
  try {
    await speakLatest(stage.transport, stage.latestModel!, EASY, 'hi-IN', CAST.raja.speaker)
    return false
  } catch (e) {
    return e instanceof SarvamError && refused(e)
  }
}

export type Try = { check: WordCheck; requestId?: string; kept: boolean }

/** Speaks the line and listens back. A take with a word lost or added is done once more, and the better one stays. */
export async function bestOfTwo(
  transport: Transport,
  p: Pick<Performance, 'line' | 'lang' | 'face'>,
  speak: () => Promise<Spoken>,
  trace: Trace[] = [],
  product: () => string = () => '',
): Promise<{ spoken: Spoken; check: WordCheck; beats?: Beat[]; tries: Try[] }> {
  const tries: (Try & { spoken: Spoken; faults: number; beats?: Beat[] })[] = []
  while (tries.length < 2) {
    const t0 = Date.now()
    const spoken = await speak()
    trace.push({ who: 'Natak', product: product(), did: tries.length === 0 ? 'performed the line' : 'performed it again', ms: Date.now() - t0, result: p.face })
    const t1 = Date.now()
    const heard = await hear(transport, spoken, p.lang, true)
    const check = compareWords(p.line, heard.text, p.face)
    const total = toWords(p.line).length
    trace.push({
      who: 'Kaan',
      product: 'Saaras v4',
      did: 'listened to the performance',
      ms: Date.now() - t1,
      result: [
        `${total - check.missing.length} of ${total} words`,
        check.missing.length ? `lost: ${check.missing.join(' ')}` : '',
        check.added.length ? `added: ${check.added.join(' ')}` : 'none added',
        check.near?.length ? `to look at: ${check.near.map(([a, b]) => `${a.join(' ')} / ${b.join(' ')}`).join(', ')}` : '',
      ].filter(Boolean).join(', '),
    })
    const beats = beatsOf(p.line, heard.words)
    tries.push({ spoken, check, ...(beats ? { beats } : {}), requestId: spoken.requestId, kept: false, faults: faults(check, spoken) })
    if (tries.at(-1)!.faults < 1) break
  }
  const best = tries.reduce((a, b) => (b.faults < a.faults ? b : a))
  best.kept = true
  if (tries.length > 1) trace.push({ who: 'Natak', product: 'a count in plain code', did: `kept take ${tries.indexOf(best) + 1} and threw the other away`, ms: 0, result: `${tries.map((x) => Math.floor(x.faults)).join(' and ')} words off` })
  return { spoken: best.spoken, check: best.check, ...(best.beats ? { beats: best.beats } : {}), tries: tries.map(({ check, requestId, kept }) => ({ check, requestId, kept })) }
}

/** Turns a failure at Sarvam into a sentence for the page. */
export function explain(e: unknown): Say {
  if (e instanceof Say) return e
  if (e instanceof SarvamError) {
    if ([401, 402, 403].includes(e.status)) return new Say('voice_off', 'Natak has lost his voice for now. The samples still play.')
    if (e.status === 400 || e.status === 422) return new Say('bad_input', 'Natak could not perform that line. Try other words.')
    return new Say('voice_busy', 'Natak is busy. Try again in a moment.', true)
  }
  return new Say('server', 'Something broke on our side. Your comic is safe.', true)
}
