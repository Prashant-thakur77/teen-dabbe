import { createHash } from 'node:crypto'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PLAIN_MOOD } from '../shared/cast.ts'
import { cleanLine, withFeeling } from '../shared/line.ts'
import { FACES, isFace, isLang } from '../shared/types.ts'
import { speakLatest, speakPlain, type Transport } from '../worker/sarvam.ts'
import type { Line, Side } from './listening.ts'
import type { Folder } from './serve.ts'

/** Refuses a line the voices cannot take, before anything is paid for. */
export function unfit(lines: Line[]): string[] {
  return lines.flatMap((l) => [
    ...(isFace(l.feeling) ? [] : [`${l.id}: "${l.feeling}" is not a feeling this command can perform. Use ${FACES.join(', ')}, or bring your own clips.`]),
    ...(isLang(l.lang) ? [] : [`${l.id}: "${l.lang}" is not a language code Sarvam speaks, such as hi-IN.`]),
    ...(l.voice ? [] : [`${l.id}: no voice is named.`]),
    ...(isLang(l.lang) && cleanLine(l.text, l.lang).cut ? [`${l.id}: the line is too long for one feeling.`] : []),
  ])
}

/** What a clip is made from. When any of it changes, the clip no longer fits its line. */
const madeFrom = (l: Line, side: Side, latest: string): string =>
  createHash('sha256').update(JSON.stringify([side, l.text, l.lang, l.voice, ...(side === 'a' ? [l.feeling, latest] : [])])).digest('hex').slice(0, 16)

/**
 * Makes both clips of every line with the same speaker. `a` has the feeling, `b` has none.
 * With no model id for the latest voice, `a` is Bulbul v4 Flash with its speed, pitch and loudness changed.
 * A clip that is there stays, unless its line was changed since. Clips somebody brought along are never touched.
 */
export async function make(t: Transport, latest: string, lines: Line[], folder: Folder, say: (s: string) => void): Promise<string[]> {
  const failed: string[] = []
  await Promise.all(
    lines.flatMap((l) =>
      (['a', 'b'] as const).map(async (side) => {
        if (!isFace(l.feeling) || !isLang(l.lang)) return
        const name = `${l.id}.${side}`
        const [there, from, now] = [folder.clip(l.id, side), folder.made()[name], madeFrom(l, side, latest)]
        if (there && (!from || from === now)) return say(`${name.padEnd(12)} there already`)
        if (there) rmSync(there)
        const { line } = cleanLine(l.text, l.lang)
        try {
          const clip =
            side === 'b' ? await speakPlain(t, line, l.lang, l.voice)
            : latest ? await speakLatest(t, latest, withFeeling(line, l.feeling), l.lang, l.voice)
            : await speakPlain(t, line, l.lang, l.voice, PLAIN_MOOD[l.feeling])
          const sound = Buffer.from(clip.b64, 'base64')
          writeFileSync(join(folder.dir, `${name}.${clip.mime === 'audio/wav' ? 'wav' : 'mp3'}`), sound)
          folder.note(name, now)
          say(`${name.padEnd(12)} ${Math.round(sound.length / 1024)} KB`)
        } catch (e) {
          const { status, code } = e as { status?: number; code?: string }
          failed.push(name)
          say(`${name.padEnd(12)} FAILED ${status ?? ''} ${status ? (code ?? '') : 'no answer'}`)
        }
      }),
    ),
  )
  return failed.sort()
}
