import { DurableObject } from 'cloudflare:workers'
import type { Face, HiddenBox, Lang, StoredBox, View } from '../shared/types.ts'
import type { Env } from './env.ts'

export type Comic = { childLang: Lang; elderLang: Lang; shareCounts: boolean; back?: boolean; expires: number; made: number }
type Guess = { face: Face; right: boolean }

/** One private comic. Deletes itself when its time is over and then remembers only that it ended. */
export class ComicRoom extends DurableObject<Env> {
  async create(comic: Comic, ownerKey: string, boxes: StoredBox[]): Promise<void> {
    await this.ctx.storage.put({ comic, ownerKey, ...Object.fromEntries(boxes.map((b) => [`box:${b.n}`, b])) })
    await this.ctx.storage.setAlarm(comic.expires)
  }

  async status(): Promise<'open' | 'ended' | 'unknown'> {
    if (await this.ctx.storage.get('ended')) return 'ended'
    const comic = await this.ctx.storage.get<Comic>('comic')
    if (!comic) return 'unknown'
    // The alarm may be late. Her comic is not.
    return comic.expires <= Date.now() ? 'ended' : 'open'
  }

  private async isOwner(key: string | null): Promise<boolean> {
    return !!key && key === (await this.ctx.storage.get<string>('ownerKey'))
  }

  /**
   * The owner sees her own three boxes in full and his box hidden. He sees the reverse.
   * Whoever drew box four holds a key to its answer. Anyone else with the link waits for her guess.
   * With `look` the owner sees his page before it is sent: her three boxes in his language with their answers, and no guess.
   */
  async view(key: string | null, look = false, fourKey: string | null = null): Promise<View | null> {
    const owner = await this.isOwner(key)
    const mine = owner && !look
    const comic = await this.ctx.storage.get<Comic>('comic')
    if (!comic || comic.expires <= Date.now()) return null
    const boxes: HiddenBox[] = []
    for (const n of owner && look ? [1, 2, 3] : [1, 2, 3, 4]) {
      const box = await this.ctx.storage.get<StoredBox>(`box:${n}`)
      if (!box) continue
      const guess = await this.ctx.storage.get<Guess>(`guess:${n}`)
      if (owner && look) boxes.push(show(box, false, true))
      else boxes.push(show(box, mine, n === 4 ? !mine && !!fourKey && fourKey === (await this.ctx.storage.get('fourKey')) : mine, guess))
    }
    return {
      mine,
      childLang: comic.childLang,
      elderLang: comic.elderLang,
      back: comic.back === true,
      expires: comic.expires,
      boxes,
      four: boxes.some((b) => b.n === 4),
      version: await this.version(),
    }
  }

  async state(): Promise<{ guesses: number; four: boolean; version: number }> {
    const guesses = await this.ctx.storage.list({ prefix: 'guess:' })
    return {
      guesses: guesses.size,
      four: !!(await this.ctx.storage.get('box:4')),
      version: await this.version(),
    }
  }

  async childLang(): Promise<Lang | null> {
    return (await this.ctx.storage.get<Comic>('comic'))?.childLang ?? null
  }

  /** For the picture and words above the link. Nothing once the comic has ended. */
  async guestLang(): Promise<Lang | null> {
    return (await this.ctx.storage.get<Comic>('comic'))?.elderLang ?? null
  }

  /** Boxes 1 to 3 are for him to guess, box 4 for her. The first guess stands. */
  async guess(n: number, face: Face, key: string | null) {
    const owner = await this.isOwner(key)
    if (owner !== (n === 4)) return { error: 'not_yours' as const }
    const box = await this.ctx.storage.get<StoredBox>(`box:${n}`)
    if (!box?.take || box.plays !== 'performed') return { error: 'not_found' as const }
    const meant = box.take.face
    const earlier = await this.ctx.storage.get<Guess>(`guess:${n}`)
    if (earlier) return { meant, right: earlier.right, heard: earlier.face, first: false, counted: false as const }
    const right = meant === face
    await this.ctx.storage.put(`guess:${n}`, { face, right } satisfies Guess)
    await this.bump()
    const comic = (await this.ctx.storage.get<Comic>('comic'))!
    const played = box.carried?.take ?? box.take
    return {
      meant,
      right,
      heard: face,
      first: true,
      counted: comic.shareCounts ? { lang: played.lang, voice: played.voice, arm: played.arm } : (false as const),
    }
  }

  /**
   * His box. The first one stands, as with the guesses. The key opens its answer on the phone that drew it,
   * and with the same key it may come again until she has guessed.
   * His box takes a while to get here. If the comic was deleted meanwhile, nothing of it is kept.
   */
  async four(box: StoredBox, fourKey: string): Promise<'yours' | 'taken' | 'ended'> {
    if (!(await this.ctx.storage.get('comic'))) return 'ended'
    const kept = await this.ctx.storage.get<string>('fourKey')
    if (kept && kept !== fourKey) return 'taken'
    if (await this.ctx.storage.get('guess:4')) return 'yours'
    await this.ctx.storage.put({ 'box:4': box, fourKey })
    await this.bump()
    return 'yours'
  }

  async end(key: string | null): Promise<boolean> {
    if (!(await this.isOwner(key))) return false
    await this.erase()
    return true
  }

  override async alarm(): Promise<void> {
    await this.erase()
  }

  /** Goes up with every guess and every box four, so an open page knows when to look again. */
  private async version(): Promise<number> {
    return (await this.ctx.storage.get<number>('version')) ?? 0
  }

  private async bump(): Promise<void> {
    await this.ctx.storage.put('version', (await this.version()) + 1)
  }

  private async erase(): Promise<void> {
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
    await this.ctx.storage.put('ended', true)
  }
}

/** One box as one reader gets it. `knows`: the answer may leave the server before any guess. */
function show(box: StoredBox, ownerLooks: boolean, knows: boolean, guess?: Guess): HiddenBox {
  const sameSide = ownerLooks === (box.by === 'child')
  const translated = !sameSide && box.carried?.take ? box.carried.take : null
  const played = translated ?? box.take
  const clip = box.plays === 'own' ? box.own : box.plays === 'silent' ? null : (played?.clip ?? null)
  const label =
    box.plays === 'own' ? 'own-voice'
    : box.plays === 'silent' ? 'none'
    : translated ? 'translated'
    : !sameSide && box.carried ? 'her-words'
    : 'none'
  const open = knows || !!guess
  return {
    n: box.n,
    by: box.by,
    drawing: box.drawing,
    ...(box.mouth ? { mouth: box.mouth } : {}),
    plays: box.plays,
    label,
    clip,
    ...(box.plays === 'performed' && played?.arm === 'plain-mood' ? { plainer: true as const } : {}),
    ...(sameSide ? (box.plays === 'own' && box.line ? { caption: { line: box.line, lang: box.lang, translated: false } } : {}) : box.caption ? { caption: box.caption } : {}),
    ...(translated && box.take ? { original: box.take.clip } : {}),
    ...(open && box.take && played ? { truth: { meant: box.take.face, line: played.line, lang: played.lang, ...(played.beats ? { beats: played.beats } : {}) } } : {}),
    ...(guess ? { guess } : {}),
  }
}
