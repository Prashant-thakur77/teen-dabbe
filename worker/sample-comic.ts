import { MOUTHS } from '../shared/drawings.ts'
import { HOME_CLIPS } from '../shared/home-clips.ts'
import { HOME, type Reader } from '../shared/lines.ts'
import type { Lang, Sound, StoredBox, Take } from '../shared/types.ts'
import { toBase64 } from './bytes.ts'
import type { Env } from './env.ts'
import { Say } from './errors.ts'
import { sealCarried, sealTake } from './seal.ts'

type Assets = NonNullable<Env['ASSETS']>
const { files: FILES, beats: BEATS = {} } = HOME_CLIPS

async function clip(assets: Assets, id: string): Promise<Sound> {
  const res = FILES[id] ? await assets.fetch(`https://localhost${FILES[id]}`) : null
  const mime = res?.headers.get('content-type')?.split(';')[0] ?? ''
  if (!res?.ok || !mime.startsWith('audio/')) throw new Say('voice_off', 'The sample comic has no voices yet.')
  return { mime: mime === 'audio/x-wav' ? 'audio/wav' : mime, b64: toBase64(new Uint8Array(await res.arrayBuffer())) }
}

/** The three boxes of the sample story as a family comic. All from stored clips, so it needs no call to Sarvam. */
export function sampleBoxes(assets: Assets, secret: string, to: Reader): Promise<StoredBox[]> {
  return Promise.all(
    HOME.map(async (b, i): Promise<StoredBox> => {
      const take = async (id: string, line: string, lang: Lang): Promise<Take> =>
        sealTake(secret, {
          line, lang, face: b.face, voice: b.voice, arm: 'latest', clip: await clip(assets, id), takes: 1, ms: 0,
          // Listened to when the clip was made. See scripts/samples.ts.
          check: { said: line, heard: line, missing: [], added: [], clean: true, laughSounds: 0 },
          ...(BEATS[id] ? { beats: BEATS[id] } : {}),
        })
      const his = to === 'en-IN' ? { id: `${b.id}-en`, line: b.english } : { id: `${b.id}-ta`, line: b.tamil }
      return {
        n: (i + 1) as 1 | 2 | 3, by: 'child', drawing: b.drawing, mouth: MOUTHS[b.figure], plays: 'performed', lang: 'hi-IN', own: null,
        take: await take(b.id, b.line, 'hi-IN'),
        carried: to === 'hi-IN' ? null : await sealCarried(secret, b.line, {
          lang: to, line: his.line, guard: { by: 'none', adds: null, loses: null, passed: true }, take: await take(his.id, his.line, to),
        }),
      }
    }),
  )
}
