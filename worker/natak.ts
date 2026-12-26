import { CAST, PLAIN_MOOD } from '../shared/cast.ts'
import type { Beat, Face, Lang, Pair, Take, Trace, VoiceId, WordCheck } from '../shared/types.ts'
import { beatsOf, compareWords, toWords } from '../shared/words.ts'
import { Say } from './errors.ts'
import { performLine } from './perform.ts'
import { hear, SarvamError, speakLatest, speakPlain, type Spoken, type Transport } from './sarvam.ts'
import { sealTake } from './seal.ts'

/** Natak, the performer. One line, one face. Listens back to every take before anyone hears it. */

export type Performance = { line: string; lang: Lang; face: Face; voice: VoiceId; plain?: boolean }
export type Stage = { transport: Transport; latestModel?: string; secret: string }

const CLOSED_FOR = 30 * 60_000
/** Sarvam broke or stayed silent. The next box should not have to wait for the same silence. */
const RESTS_FOR = 30_000
let closedUntil = 0
/** A line the latest voice can always take, in its own standard voice, if this account may use it at all. */
const EASY = 'नमस्ते।'
export const latestIsOpen = (model?: string): boolean => !!model && Date.now() >= closedUntil
export const reopen = (): void => void (closedUntil = 0)

/** A word that is only spelt another way breaks a tie, and never costs another take. */
const faults = (c: WordCheck, spoken: Spoken) => c.missing.length + c.added.length + (c.changed?.length ?? 0) + (feelingWasChanged(spoken) ? 1 : 0) + (c.near?.length ?? 0) / 100
/** Sarvam warns when it swapped a feeling for another one. */
const feelingWasChanged = (s: Spoken) => s.warnings.some((w) => /tag/i.test(w))

export async function natakPerforms(stage: Stage, p: Performance): Promise<{ take: Take; trace: Trace[] }> {
  const trace: Trace[] = []
  const speaker = CAST[p.voice].speaker
  let acted = false
  let arm: Take['arm'] = !p.plain && latestIsOpen(stage.latestModel) ? 'latest' : 'plain-mood'

  const speak = async (): Promise<Spoken & { arm: Take['arm'] }> => {
    if (arm === 'latest') {
      const t0 = Date.now()
      try {
        const spoken = await performLine(stage.transport, stage.latestModel!, p, speaker)
        acted = true
        return { ...spoken, arm }
      } catch (e) {
        // Whatever the latest voice cannot do, the plainer one does, and the page says which of them she hears.
        // Only an empty account or a wrong key stops both.
        if (!(e instanceof SarvamError) || e.status === 401 || e.status === 402) throw e
        // A refusal can mean that the voice is not open for this account, or only that it will not say this line.
        // One easy line tells them apart, so an odd line never takes the voice away from everybody.
        // "Too many at once" says nothing about the next line, so only this one gets the plainer voice.
        if (refused(e)) closedUntil = (await isClosed(stage)) ? Date.now() + CLOSED_FOR : closedUntil
        else if (e.status !== 429) closedUntil = Date.now() + RESTS_FOR
        // A take with her feeling and one word off is worth more than a clean one without the feeling.
        if (acted) throw e
        trace.push({ who: 'Natak', product: "Sarvam's latest TTS model", did: 'could not perform the line', ms: Date.now() - t0, result: 'the plainer voice takes it' })
        arm = 'plain-mood'
      }
    }
    return { ...(await speakPlain(stage.transport, p.line, p.lang, speaker, PLAIN_MOOD[p.face])), arm }
  }

  const begun = Date.now()
  const { spoken, check, beats, tries } = await bestOfTwo(stage.transport, p, speak, trace)
  const take = await sealTake(stage.secret, {
    line: p.line,
    lang: p.lang,
    face: p.face,
    voice: p.voice,
    arm: spoken.arm ?? 'plain-mood',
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
    await speakLatest(stage.transport, stage.latestModel!, EASY, 'hi-IN')
    return false
  } catch (e) {
    return e instanceof SarvamError && refused(e)
  }
}

const pairs = (list: Pair[]): string => list.map(([a, b]) => `${a.join(' ')} / ${b.join(' ')}`).join(', ')

export type Try = { check: WordCheck; requestId?: string; kept: boolean }

const PRODUCT = { latest: "Sarvam's latest TTS model", 'plain-mood': 'Bulbul v4 Flash' } as const
type Clip = Spoken & { arm?: Take['arm'] }

/**
 * Speaks the line and listens back. A take with a word lost, added or perhaps changed is done once more, and the better one stays.
 * When the second take fails, the first is still a take.
 */
export async function bestOfTwo(
  transport: Transport,
  p: Pick<Performance, 'line' | 'lang' | 'face'>,
  speak: () => Promise<Clip>,
  trace: Trace[] = [],
): Promise<{ spoken: Clip; check: WordCheck; beats?: Beat[]; tries: Try[] }> {
  const tries: (Try & { spoken: Clip; faults: number; beats?: Beat[] })[] = []
  const once = async () => {
    const t0 = Date.now()
    const spoken = await speak()
    trace.push({ who: 'Natak', product: PRODUCT[spoken.arm ?? 'plain-mood'], did: tries.length === 0 ? 'performed the line' : 'performed it again', ms: Date.now() - t0, result: p.face })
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
        check.changed?.length ? `perhaps another word: ${pairs(check.changed)}` : '',
        check.near && check.near.length > (check.changed?.length ?? 0) ? `spelt another way: ${pairs(check.near.filter((x) => !check.changed?.includes(x)))}` : '',
      ].filter(Boolean).join(', '),
    })
    const beats = beatsOf(p.line, heard.words)
    tries.push({ spoken, check, ...(beats ? { beats } : {}), requestId: spoken.requestId, kept: false, faults: faults(check, spoken) })
  }
  await once()
  if (tries[0]!.faults >= 1) {
    await once().catch(() => trace.push({ who: 'Natak', product: 'a rule in plain code', did: 'could not do it again', ms: 0, result: 'the first take stays' }))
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
