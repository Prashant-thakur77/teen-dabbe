import { DurableObject } from 'cloudflare:workers'
import { hex, sha256 } from './bytes.ts'
import type { Env } from './env.ts'

export type Action = 'hear' | 'perform' | 'link' | 'four' | 'paper' | 'family' | 'miss' | 'guess' | 'ask' | 'sit' | 'note'

/** Sarvam's credits that the whole day may use up. One credit is one rupee. */
export const CREDITS_A_DAY = 250

/**
 * How often in one day. `credits` is what one of them usually costs at Sarvam: a line of about forty letters and two takes,
 * a recording of five seconds heard twice, a sheet with three written lines. What costs nothing has a wide limit.
 * `first` is about one comic. The last part of the day is kept for those who have not had that much yet,
 * so a few busy addresses cannot close the stage for everybody.
 */
export const ALLOWED: Record<Action, { you: number; everyone: number; credits: number; first?: number }> = {
  hear: { you: 40, everyone: 400, credits: 0.1, first: 6 },
  perform: { you: 76, everyone: 380, credits: 0.4, first: 12 },
  // Links cost nothing at Sarvam, and a whole school or office can share one address.
  link: { you: 30, everyone: 1000, credits: 0 },
  four: { you: 30, everyone: 1000, credits: 0 },
  paper: { you: 6, everyone: 30, credits: 1 },
  family: { you: 5, everyone: 500, credits: 0 },
  ask: { you: 20, everyone: 300, credits: 0.05, first: 4 },
  // Twenty seconds at Dictate, reading it back, and two questions to the guard.
  note: { you: 8, everyone: 50, credits: 0.25, first: 3 },
  miss: { you: 60, everyone: 3000, credits: 0 },
  guess: { you: 200, everyone: 20_000, credits: 0 },
  sit: { you: 60, everyone: 2000, credits: 0 },
}

/** Three parts in ten of a day are for people who come for the first time. */
export const KEPT = 0.3

/** A home with IPv6 has endless addresses that all begin alike, so only the first half of one counts. */
export function household(address: string): string {
  if (!address.includes(':') || address.includes('.')) return address.replace(/^.*:/, '')
  const [front = '', back] = address.toLowerCase().split('::')
  const list = (s?: string) => (s ? s.split(':') : [])
  const parts = back === undefined ? list(front) : [...list(front), ...Array<string>(Math.max(0, 8 - list(front).length - list(back).length)).fill('0'), ...list(back)]
  return parts.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, '')).join(':')
}

/** One object for each day. Knows how often, never who: addresses are hashed with a salt that dies with the day. */
export class Gate extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS used (who TEXT, action TEXT, n INTEGER, PRIMARY KEY (who, action))')
  }

  /**
   * `more`: how many times the usual share this one has. `always`: a judge is not turned away because others have used up the day.
   * `times`: how much of the share is used at once. With 0 nothing is used, it only answers.
   */
  async use(address: string, action: Action, more = 1, always = false, times = 1): Promise<'ok' | 'you' | 'everyone'> {
    let salt = await this.ctx.storage.get<string>('salt')
    if (!salt) {
      salt = crypto.randomUUID()
      await this.ctx.storage.put('salt', salt)
      await this.ctx.storage.setAlarm(Date.now() + 36 * 3_600_000)
    }
    const who = hex(await sha256(salt + household(address))).slice(0, 16)
    const { you, everyone, first } = ALLOWED[action]
    const [mine, all] = [this.count(who, action), this.count('*', action)]
    if (!always && all >= (first && mine >= first ? everyone * (1 - KEPT) : everyone)) return 'everyone'
    if (mine >= you * more) return 'you'
    if (!times) return 'ok'
    for (const w of [who, '*']) {
      this.ctx.storage.sql.exec(
        'INSERT INTO used VALUES (?, ?, ?) ON CONFLICT (who, action) DO UPDATE SET n = n + excluded.n', w, action, times,
      )
    }
    return 'ok'
  }

  private count(who: string, action: Action): number {
    const [row] = this.ctx.storage.sql.exec<{ n: number }>('SELECT n FROM used WHERE who = ? AND action = ?', who, action).toArray()
    return row?.n ?? 0
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll()
  }
}
