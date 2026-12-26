import { partsOf, withFeeling } from '../shared/line.ts'
import { joinMp3 } from '../shared/mp3.ts'
import type { Face, Lang } from '../shared/types.ts'
import { fromBase64, toBase64 } from './bytes.ts'
import { SarvamError, speakLatest, type Spoken, type Transport } from './sarvam.ts'

export type Script = { line: string; lang: Lang; face: Face }

/** A whisper turns into plain talk by the end of a long line, so each part of one is asked for by itself. The other faces go in one piece: docs/EVAL.md, part 4. */
export const inParts = ({ line, face }: Script): string[] => (face === 'whisper' ? partsOf(line) : [line])

/** One line in Sarvam's latest TTS model, with the feeling she picked. */
export async function performLine(t: Transport, model: string, script: Script, speaker?: string): Promise<Spoken> {
  const say = (text: string) => speakLatest(t, model, withFeeling(text, script.face), script.lang, speaker)
  const parts = inParts(script)
  if (parts.length === 1) return say(script.line)
  const spoken = await Promise.all(parts.map(say)).catch((e: unknown) => {
    // An empty account or a wrong key fails again. Anything else may only be this one part.
    if (!(e instanceof SarvamError) || [401, 402, 403].includes(e.status)) throw e
    return []
  })
  const joined = joinMp3(spoken.map((s) => fromBase64(s.b64)))
  if (!joined) return say(script.line)
  return {
    mime: spoken[0]!.mime,
    b64: toBase64(joined),
    requestId: spoken.flatMap((s) => s.requestId ?? []).join(' ') || undefined,
    warnings: spoken.flatMap((s) => s.warnings),
  }
}
