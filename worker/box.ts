import { cleanLine } from '../shared/line.ts'
import { isLang, LIMITS, type Carried, type Drawing, type Sound, type StoredBox } from '../shared/types.ts'
import { Say } from './errors.ts'
import { bare, bareCarried, isOurCarried, isOurTake } from './seal.ts'

const bad = (what: string) => new Say('bad_input', what)
const SOUND = /^audio\/(?:mpeg|wav|webm|mp4|ogg)(?:;codecs=[\w.]+)?$/
export const isSoundKind = (mime: unknown): mime is string => typeof mime === 'string' && SOUND.test(mime)
const PICTURE = /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/=]+$/

export function checkSound(s: unknown): Sound {
  const { mime, b64 } = (s ?? {}) as Partial<Sound>
  if (!isSoundKind(mime) || typeof b64 !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(b64)) throw bad('That sound cannot be read.')
  if (b64.length * 0.75 > LIMITS.clipBytes) throw new Say('too_big', 'That sound is too long.')
  return { mime, b64 }
}

export function checkDrawing(d: unknown): Drawing {
  const { strokes, image } = (d ?? {}) as Partial<Drawing>
  if (!Array.isArray(strokes) || strokes.length > LIMITS.strokes) throw bad('That drawing cannot be read.')
  let points = 0
  const clean = strokes.map((s) => {
    const p = Array.isArray(s?.p) ? s.p.map(Number) : []
    points += p.length / 2
    if (p.length % 2 || p.some((v) => !Number.isFinite(v) || v < -50 || v > 1050)) throw bad('That drawing cannot be read.')
    return { c: Math.max(0, Math.min(5, Math.trunc(Number(s.c) || 0))), w: Math.max(2, Math.min(40, Number(s.w) || 8)), p }
  })
  if (points > LIMITS.points) throw new Say('too_big', 'That drawing is too full.')
  if (image !== undefined && (typeof image !== 'string' || !PICTURE.test(image) || image.length * 0.75 > LIMITS.imageBytes)) {
    throw bad('That picture cannot be used.')
  }
  return { strokes: clean.filter((s) => s.p.length > 0), ...(image ? { image } : {}) }
}

/**
 * Lets a box into a comic only when each performed clip was made by this server.
 * Any other sound is a person's recording and needs the tick.
 */
export async function checkBox(secret: string, raw: unknown, n: 1 | 2 | 3 | 4, by: 'child' | 'elder', ownVoice: boolean): Promise<StoredBox> {
  const b = (raw ?? {}) as Partial<StoredBox>
  if (!isLang(b.lang)) throw bad('Which language is this box in?')
  const drawing = checkDrawing(b.drawing)
  const mouth =
    b.mouth && Number.isFinite(b.mouth.x) && Number.isFinite(b.mouth.y) ? { x: Number(b.mouth.x), y: Number(b.mouth.y) } : undefined
  const base = { n, by, drawing, lang: b.lang, ...(mouth ? { mouth } : {}) }

  const itsOwn = async (carried: Carried | null | undefined, line: string) => {
    if (!carried) return null
    if (!(await isOurCarried(secret, line, carried))) throw bad('That translation was not made here.')
    return bareCarried(carried)
  }

  if (b.plays === 'silent') return { ...base, plays: 'silent', take: null, carried: null, own: null }

  if (b.plays === 'own') {
    if (!ownVoice) throw new Say('consent_needed', 'This box plays a real voice. Tick the box that allows it, or make it silent.')
    const line = typeof b.line === 'string' ? cleanLine(b.line, b.lang).line : ''
    // Without its words nobody can check what a recording says.
    if (!line) throw bad(`Write down what box ${n} says. A recording goes on a link only with its words.`)
    // Its words in the other language, as they were looked at before sending. They are only ever read.
    return { ...base, plays: 'own', take: null, carried: await itsOwn(b.carried, line), own: checkSound(b.own), line }
  }

  if (b.plays !== 'performed' || !b.take || !(await isOurTake(secret, b.take))) {
    throw bad(`Box ${n} has to be performed once more before it can go on a link. Open it and pick its face again.`)
  }
  return { ...base, lang: b.take.lang, plays: 'performed', take: bare(b.take), carried: await itsOwn(b.carried, b.take.line), own: null }
}
