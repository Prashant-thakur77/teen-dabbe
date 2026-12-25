import { DurableObject } from 'cloudflare:workers'
import type { Count, MissRow, Source, WrongRow } from '../shared/evidence.ts'
import type { Arm, Face, Lang, VoiceId } from '../shared/types.ts'
import type { Env } from './env.ts'

export type GuessRow = {
  source: Source
  panel?: string
  seat?: number
  lineId?: string
  set: 'fitting' | 'neutral' | 'family'
  lang: Lang
  voice: VoiceId
  arm: Arm
  meant: Face
  heard: Face
  heardMs: number
  player: string
  round: string
}

const SEAT_HELD_FOR = 30 * 60_000
const SPENT_KEPT_FOR = 86_400_000

/** Counts guesses and misses. Holds no words, no drawings and no names. */
export class Ledger extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS guesses (
        at INTEGER, source TEXT, panel TEXT, seat INTEGER, line_id TEXT, line_set TEXT, lang TEXT, voice TEXT, arm TEXT,
        meant TEXT, heard TEXT, heard_ms INTEGER, player TEXT, round TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS misses (
        at INTEGER, kind TEXT, face TEXT, lang TEXT, voice TEXT, arm TEXT, take INTEGER, missing INTEGER, added INTEGER, changed INTEGER);
      CREATE TABLE IF NOT EXISTS seats (
        panel TEXT, seat INTEGER, person TEXT, began INTEGER, hindi INTEGER, first INTEGER, PRIMARY KEY (panel, person));
      CREATE TABLE IF NOT EXISTS spent (once TEXT PRIMARY KEY, at INTEGER);
    `)
  }

  /** True the first time only. Whoever has seen an answer cannot give it again as a guess. */
  spend(once: string): boolean {
    const sql = this.ctx.storage.sql
    sql.exec('DELETE FROM spent WHERE at < ?', Date.now() - SPENT_KEPT_FOR)
    return sql.exec('INSERT OR IGNORE INTO spent VALUES (?, ?)', once, Date.now()).rowsWritten > 0
  }

  /** A family deleted its comic, so its guesses go too. */
  forget(comic: string): void {
    this.ctx.storage.sql.exec("DELETE FROM guesses WHERE source = 'family' AND substr(round, 1, ?) = ?", comic.length + 1, `${comic}:`)
  }

  /** False when this round was already answered, came too fast, or this player already knows the line. */
  guess(g: GuessRow): boolean {
    if (g.heardMs < 700) return false
    const sql = this.ctx.storage.sql
    const heardBefore = "SELECT 1 FROM guesses WHERE player = ? AND source = 'visitor' AND line_id = ?"
    if (g.source === 'visitor' && sql.exec(heardBefore, g.player, g.lineId ?? '').toArray().length > 0) return false
    return sql.exec(
      'INSERT OR IGNORE INTO guesses VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      Date.now(), g.source, g.panel ?? null, g.seat ?? null, g.lineId ?? null, g.set, g.lang, g.voice, g.arm,
      g.meant, g.heard, Math.round(g.heardMs), g.player, g.round,
    ).rowsWritten > 0
  }

  miss(m: MissRow): void {
    this.ctx.storage.sql.exec(
      'INSERT INTO misses VALUES (?,?,?,?,?,?,?,?,?,?)',
      Date.now(), m.kind, m.face, m.lang, m.voice, m.arm, m.take, m.missing, m.added, m.changed,
    )
  }

  /** How often each line was played each way, so the rarer way can be dealt more often. */
  plays(): { lineId: string; arm: Arm; n: number }[] {
    return this.ctx.storage.sql
      .exec<{ lineId: string; arm: Arm; n: number }>(
        "SELECT line_id AS lineId, arm, count(*) AS n FROM guesses WHERE source = 'visitor' AND line_id IS NOT NULL GROUP BY line_id, arm",
      )
      .toArray()
  }

  /** Counts for the results page. Panel and visitors are never added together. */
  counts(source: Source, panel?: string): Count[] {
    return this.ctx.storage.sql
      .exec<Count>(
        `SELECT line_set AS "set", lang, voice, arm, meant, heard, count(*) AS n FROM guesses
         WHERE source = ? AND (? IS NULL OR panel = ?) GROUP BY line_set, lang, voice, arm, meant, heard`,
        source, panel ?? null, panel ?? null,
      )
      .toArray()
  }

  misses(): (MissRow & { at: number })[] {
    return this.ctx.storage.sql.exec<MissRow & { at: number }>('SELECT * FROM misses ORDER BY at').toArray()
  }

  /** Guesses that missed, for the report. Listeners of the test are reported from the saved file instead. */
  wrong(): WrongRow[] {
    return this.ctx.storage.sql
      .exec<WrongRow>(
        `SELECT at, source, line_id AS lineId, lang, voice, arm, meant, heard FROM guesses
         WHERE meant <> heard AND source <> 'panel' ORDER BY at DESC LIMIT 5000`,
      )
      .toArray()
  }

  /** The lowest seat that nobody holds and nobody eligible has finished. */
  sit(panel: string, person: string, hindi: boolean, first: boolean): number {
    const sql = this.ctx.storage.sql
    const [mine] = sql.exec<{ seat: number }>('SELECT seat FROM seats WHERE person = ? AND panel = ?', person, panel).toArray()
    if (mine) return mine.seat
    // Someone who took an earlier test already knows the lines.
    const before = sql.exec('SELECT 1 FROM seats WHERE person = ? AND panel <> ?', person, panel).toArray().length > 0
    const eligible = hindi && first && !before
    const held = new Set(
      sql
        .exec<{ seat: number }>(
          `SELECT s.seat FROM seats s WHERE s.panel = ? AND s.hindi = 1 AND s.first = 1 AND (
             s.began > ? OR (SELECT count(*) FROM guesses g WHERE g.player = s.person AND g.panel = s.panel) >= 12)`,
          panel, Date.now() - SEAT_HELD_FOR,
        )
        .toArray()
        .map((r) => r.seat),
    )
    // People who do not qualify still take part, on seats that never decide anything.
    let seat = eligible ? 0 : 1000
    while (held.has(seat)) seat++
    sql.exec('INSERT INTO seats VALUES (?,?,?,?,?,?)', panel, seat, person, Date.now(), hindi ? 1 : 0, first && !before ? 1 : 0)
    return seat
  }

  /** Raw rows of one listening test, for the evidence file. */
  exportPanel(panel: string) {
    return this.ctx.storage.sql
      .exec(
        `SELECT g.at, g.seat, g.line_id, g.voice, g.arm, g.meant, g.heard, g.heard_ms, s.hindi, s.first,
                substr(g.player, 1, 6) AS person
         FROM guesses g JOIN seats s ON s.person = g.player AND s.panel = g.panel WHERE g.panel = ? ORDER BY g.at`,
        panel,
      )
      .toArray()
  }
}
