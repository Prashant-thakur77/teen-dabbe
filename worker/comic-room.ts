import { DurableObject } from 'cloudflare:workers'
import type { Drawing, Face, Lang, Plays, Point, Sound, StoredBox } from '../shared/types.ts'
import type { Env } from './env.ts'

export type Comic = { childLang: Lang; elderLang: Lang; shareCounts: boolean; expires: number; made: number }
type Guess = { face: Face; right: boolean }

/** What a guesser may know before the guess. Fields are named one by one, so nothing can slip through. */
export type HiddenBox = {
  n: number
  by: 'child' | 'elder'
  drawing: Drawing
  mouth?: Point
  plays: Plays
  label: 'none' | 'translated' | 'her-words' | 'own-voice' | 'plainer'
  clip: Sound | null
  original?: Sound
  /** Only once the looker may know: her own boxes, or after the guess. */
  truth?: { meant: Face; line: string }
  guess?: Guess
}
export type View = { mine: boolean; childLang: Lang; elderLang: Lang; expires: number; boxes: HiddenBox[]; four: boolean }

/** One private comic. Deletes itself when its time is over and then remembers only that it ended. */
export class ComicRoom extends DurableObject<Env> {
  async create(comic: Comic, ownerKey: string, boxes: StoredBox[]): Promise<void> {
    await this.ctx.storage.put({ comic, ownerKey, ...Object.fromEntries(boxes.map((b) => [`box:${b.n}`, b])) })
    await this.ctx.storage.setAlarm(comic.expires)
  }

  async status(): Promise<'open' | 'ended' | 'unknown'> {
    if (await this.ctx.storage.get('ended')) return 'ended'
    return (await this.ctx.storage.get('comic')) ? 'open' : 'unknown'
  }

  private async isOwner(key: string | null): Promise<boolean> {
    return !!key && key === (await this.ctx.storage.get<string>('ownerKey'))
  }

  /** The owner sees her own three boxes in full and his box hidden. He sees the reverse. */
  async view(key: string | null): Promise<View> {
    const mine = await this.isOwner(key)
    const comic = (await this.ctx.storage.get<Comic>('comic'))!
    const boxes: HiddenBox[] = []
    for (const n of [1, 2, 3, 4]) {
      const box = await this.ctx.storage.get<StoredBox>(`box:${n}`)
      if (box) boxes.push(show(box, mine, await this.ctx.storage.get<Guess>(`guess:${n}`)))
    }
    return {
      mine,
      childLang: comic.childLang,
      elderLang: comic.elderLang,
      expires: comic.expires,
      boxes,
      four: boxes.some((b) => b.n === 4),
    }
  }

  async state(): Promise<{ guesses: number; four: boolean; version: number }> {
    const guesses = await this.ctx.storage.list({ prefix: 'guess:' })
    return {
      guesses: guesses.size,
      four: !!(await this.ctx.storage.get('box:4')),
      version: (await this.ctx.storage.get<number>('version')) ?? 0,
    }
  }

  /** Boxes 1 to 3 are for him to guess, box 4 for her. The first guess stands. */
  async guess(n: number, face: Face, key: string | null) {
    const owner = await this.isOwner(key)
    if (owner !== (n === 4)) return { error: 'not_yours' as const }
    const box = await this.ctx.storage.get<StoredBox>(`box:${n}`)
    if (!box?.take || box.plays !== 'performed') return { error: 'not_found' as const }
    const meant = box.take.face
    const earlier = await this.ctx.storage.get<Guess>(`guess:${n}`)
    if (earlier) return { meant, right: earlier.right, heard: earlier.face, counted: false as const }
    const right = meant === face
    await this.ctx.storage.put(`guess:${n}`, { face, right } satisfies Guess)
    await this.bump()
    const comic = (await this.ctx.storage.get<Comic>('comic'))!
    const played = box.carried?.take ?? box.take
    return {
      meant,
      right,
      heard: face,
      counted: comic.shareCounts ? { lang: played.lang, voice: played.voice, arm: played.arm } : (false as const),
    }
  }

  /** His box. He may send it again until she has guessed. */
  async four(box: StoredBox): Promise<boolean> {
    if (await this.ctx.storage.get('guess:4')) return false
    await this.ctx.storage.put('box:4', box)
    await this.bump()
    return true
  }

  async end(key: string | null): Promise<boolean> {
    if (!(await this.isOwner(key))) return false
    await this.erase()
    return true
  }

  override async alarm(): Promise<void> {
    await this.erase()
  }

  private async bump(): Promise<void> {
    await this.ctx.storage.put('version', ((await this.ctx.storage.get<number>('version')) ?? 0) + 1)
  }

  private async erase(): Promise<void> {
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
    await this.ctx.storage.put('ended', true)
  }
}

function show(box: StoredBox, ownerLooks: boolean, guess?: Guess): HiddenBox {
  const mineToKnow = ownerLooks === (box.by === 'child')
  const translated = !mineToKnow && box.carried?.take ? box.carried.take : null
  const played = translated ?? box.take
  const clip = box.plays === 'own' ? box.own : box.plays === 'silent' ? null : (played?.clip ?? null)
  const label =
    box.plays === 'own' ? 'own-voice'
    : box.plays === 'silent' ? 'none'
    : translated ? 'translated'
    : !mineToKnow && box.carried ? 'her-words'
    : 'none'
  const open = mineToKnow || !!guess
  return {
    n: box.n,
    by: box.by,
    drawing: box.drawing,
    ...(box.mouth ? { mouth: box.mouth } : {}),
    plays: box.plays,
    label,
    clip,
    ...(translated && box.take ? { original: box.take.clip } : {}),
    ...(open && box.take ? { truth: { meant: box.take.face, line: (translated ?? box.take).line } } : {}),
    ...(guess ? { guess } : {}),
  }
}
