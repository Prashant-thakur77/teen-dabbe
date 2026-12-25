import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { feelingsOf, sideFor, ticket, type Answer, type Line, type Seat, type Side } from './listening.ts'

/** Where one test keeps its clips, its listeners and their answers. */
export class Folder {
  readonly dir: string
  constructor(dir: string) {
    this.dir = dir
  }
  clip(id: string, side: Side): string | null {
    return ['mp3', 'wav', 'm4a', 'ogg'].map((ext) => join(this.dir, `${id}.${side}.${ext}`)).find((f) => existsSync(f)) ?? null
  }
  missing(lines: Line[]): string[] {
    return lines.flatMap((l) => (['a', 'b'] as const).filter((s) => !this.clip(l.id, s)).map((s) => `${l.id}.${s}`))
  }
  private read<T>(name: string): T[] {
    const file = join(this.dir, name)
    // A computer that stopped in the middle of a write leaves half a line at the end.
    return existsSync(file) ? readFileSync(file, 'utf8').split('\n').flatMap((l) => { try { return l ? [JSON.parse(l) as T] : [] } catch { return [] } }) : []
  }
  seats = (): Seat[] => this.read<Seat>('listeners.jsonl')
  answers = (): Answer[] => this.read<Answer>('answers.jsonl')
  add(name: 'listeners' | 'answers', row: Seat | Answer): void {
    appendFileSync(join(this.dir, `${name}.jsonl`), `${JSON.stringify({ at: new Date().toISOString(), ...row })}\n`)
  }
  secret(): string {
    const file = join(this.dir, 'secret.txt')
    if (!existsSync(file)) writeFileSync(file, randomBytes(24).toString('hex'))
    return readFileSync(file, 'utf8')
  }
}

const TYPES: Record<string, string> = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css' }
const PAGE: Record<string, string> = { '/': 'index.html', '/page.js': 'page.js', '/style.css': 'style.css' }

async function json(req: IncomingMessage): Promise<Record<string, unknown>> {
  let text = ''
  for await (const part of req) {
    text += String(part)
    if (text.length > 10_000) throw new Error('too long')
  }
  return JSON.parse(text) as Record<string, unknown>
}

/** The blind page. It is told which clips to play and in what order, never what they are. */
export function pages(lines: Line[], folder: Folder): Server {
  const secret = folder.secret()
  const seats = new Map(folder.seats().map((s) => [s.person, s]))
  const done = new Set(folder.answers().map((a) => `${a.person}|${a.id}`))
  const clips = new Map<string, { line: Line; seat: Seat }>()
  const learn = (seat: Seat) => lines.forEach((line) => clips.set(ticket(secret, seat.person, line.id), { line, seat }))
  seats.forEach(learn)

  return createServer(async (req, res) => {
    const send = (status: number, body: string | Buffer, type = 'application/json') =>
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'" }).end(body)
    try {
      const path = new URL(req.url ?? '/', 'http://kit').pathname
      if (req.method === 'GET' && PAGE[path]) {
        return send(200, readFileSync(new URL(`./page/${PAGE[path]}`, import.meta.url)), TYPES[PAGE[path]!.split('.')[1]!])
      }
      if (req.method === 'GET' && path.startsWith('/clip/')) {
        const hit = clips.get(path.slice(6))
        const file = hit && folder.clip(hit.line.id, sideFor(lines, hit.seat.seat, hit.line.id))
        return file ? send(200, readFileSync(file), TYPES[file.split('.').at(-1)!]) : send(404, '{}')
      }
      if (req.method === 'POST' && path === '/start') {
        const b = await json(req)
        const person = String(b.person ?? '')
        if (!/^[\w-]{16,40}$/.test(person)) return send(400, '{}')
        if (!seats.has(person)) {
          // A page that only asks whether it can go on, after a reload or from another test.
          if (typeof b.understands !== 'boolean') return send(204, '')
          const seat = { seat: seats.size, person, understands: b.understands }
          seats.set(person, seat)
          learn(seat)
          folder.add('listeners', seat)
        }
        // Sorted by ticket, which is as good as shuffled and stays the same after a reload.
        const rounds = lines.filter((l) => !done.has(`${person}|${l.id}`)).map((l) => ticket(secret, person, l.id)).sort()
        return send(200, JSON.stringify({ rounds, total: lines.length, feelings: feelingsOf(lines) }))
      }
      if (req.method === 'POST' && path === '/guess') {
        const b = await json(req)
        const hit = clips.get(String(b.round ?? ''))
        if (!hit || !feelingsOf(lines).includes(String(b.heard))) return send(400, '{}')
        const { line, seat } = hit
        const key = `${seat.person}|${line.id}`
        if (!done.has(key)) {
          done.add(key)
          folder.add('answers', { person: seat.person, id: line.id, side: sideFor(lines, seat.seat, line.id), feeling: line.feeling, heard: String(b.heard), heardMs: Number(b.heardMs) || 0 })
        }
        return send(204, '')
      }
      return send(404, '{}')
    } catch {
      return send(400, '{}')
    }
  })
}

/** Starts on the first free port and says where the phones in the room can find it. */
export async function open(server: Server, port: number): Promise<{ port: number; addresses: string[] }> {
  for (let p = port; p < port + 20; p++) {
    const free = await new Promise<boolean>((ok, fail) => {
      server.once('error', (e: NodeJS.ErrnoException) => (e.code === 'EADDRINUSE' ? ok(false) : fail(e)))
      server.listen(p, () => ok(true))
    })
    server.removeAllListeners('error')
    if (!free) continue
    const own = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => `http://${n!.address}:${p}`)
    return { port: p, addresses: [`http://localhost:${p}`, ...own] }
  }
  throw new Error(`Ports ${port} to ${port + 19} are all in use.`)
}
