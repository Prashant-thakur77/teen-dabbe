import { DurableObject } from 'cloudflare:workers'
import { hex, sha256 } from './bytes.ts'
import type { Env } from './env.ts'

export type Action = 'hear' | 'perform' | 'link' | 'four' | 'paper' | 'family' | 'miss' | 'guess' | 'ask' | 'sit'

export const ALLOWED: Record<Action, { you: number; everyone: number }> = {
  hear: { you: 40, everyone: 1500 },
  perform: { you: 40, everyone: 1500 },
  // Links cost nothing at Sarvam, and a whole school or office can share one address.
  link: { you: 30, everyone: 1000 },
  four: { you: 30, everyone: 1000 },
  paper: { you: 6, everyone: 100 },
  family: { you: 5, everyone: 500 },
  ask: { you: 20, everyone: 1000 },
  miss: { you: 60, everyone: 3000 },
  guess: { you: 200, everyone: 20_000 },
  sit: { you: 60, everyone: 2000 },
}

/** One object for each day. Knows how often, never who: addresses are hashed with a salt that dies with the day. */
export class Gate extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS used (who TEXT, action TEXT, n INTEGER, PRIMARY KEY (who, action))')
  }

  /** `always`: a judge is not turned away because others have used up the day. Without `count` nothing is used, it only answers. */
  async use(address: string, action: Action, more = 1, always = false, count = true): Promise<'ok' | 'you' | 'everyone'> {
    let salt = await this.ctx.storage.get<string>('salt')
    if (!salt) {
      salt = crypto.randomUUID()
      await this.ctx.storage.put('salt', salt)
      await this.ctx.storage.setAlarm(Date.now() + 36 * 3_600_000)
    }
    const who = hex(await sha256(salt + address)).slice(0, 16)
    if (!always && this.count('*', action) >= ALLOWED[action].everyone) return 'everyone'
    if (this.count(who, action) >= ALLOWED[action].you * more) return 'you'
    if (!count) return 'ok'
    for (const w of [who, '*']) {
      this.ctx.storage.sql.exec(
        'INSERT INTO used VALUES (?, ?, 1) ON CONFLICT (who, action) DO UPDATE SET n = n + 1', w, action,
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
