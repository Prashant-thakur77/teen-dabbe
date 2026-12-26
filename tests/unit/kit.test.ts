import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { asText, readLines, report, sideFor, type Line, type Seat } from '../../kit/listening.ts'
import { make, unfit } from '../../kit/make.ts'
import { Folder, open, pages } from '../../kit/serve.ts'
import type { Call, Transport } from '../../worker/sarvam.ts'

const LINES = readLines(readFileSync(new URL('../../kit/lines.csv', import.meta.url), 'utf8'))
const undo: (() => void)[] = []
afterEach(() => undo.splice(0).forEach((f) => f()))
const folder = (): Folder => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-'))
  undo.push(() => rmSync(dir, { recursive: true, force: true }))
  return new Folder(dir)
}
// Each test gets its own port, because fetch keeps connections to a closed server for a moment.
let nextPort = 4300
const start = async (server: Server, port = (nextPort += 10)): Promise<number> => {
  const at = await open(server, port)
  undo.push(() => void server.close())
  return at.port
}

describe('the lines file', () => {
  it('reads quotes, commas, Windows line ends and a byte order mark', () => {
    const lines = readLines('\uFEFFid,voice,text,feeling,lang\r\none,v,"Stop, she said ""now""",angry,en-IN\r\ntwo,v,Fine,sad,en-IN\r\n')
    expect(lines).toEqual([
      { id: 'one', voice: 'v', text: 'Stop, she said "now"', feeling: 'angry', lang: 'en-IN' },
      { id: 'two', voice: 'v', text: 'Fine', feeling: 'sad', lang: 'en-IN' },
    ])
  })
  it.each([
    ['id,text,lang,voice\na,b,c,d', /Missing: feeling/],
    ['id,text,lang,feeling,voice\na,x,hi-IN,sad,v\na,y,hi-IN,angry,v', /Two lines are called "a"/],
    ['id,text,lang,feeling,voice\n../a,x,hi-IN,sad,v', /cannot be an id/],
    ['id,text,lang,feeling,voice\na,x,hi-IN,sad,v\nb,y,hi-IN,sad,v', /at least two feelings/],
    ['', /first row must name/],
  ])('explains what is wrong with %j', (csv, message) => expect(() => readLines(csv)).toThrow(message))
})

describe('who hears what', () => {
  it('gives each listener half of every feeling from each side, and the next one the other half', () => {
    for (const seat of [0, 1, 2, 3]) {
      for (const feeling of ['angry', 'sad', 'laugh', 'whisper']) {
        const sides = LINES.filter((l) => l.feeling === feeling).map((l) => sideFor(LINES, seat, l.id))
        expect(sides.sort()).toEqual(['a', 'b'])
      }
      for (const l of LINES) expect(sideFor(LINES, seat, l.id)).not.toBe(sideFor(LINES, seat + 1, l.id))
    }
  })
})

describe('making the clips', () => {
  const recorder = (fail: (c: Call) => boolean = () => false) => {
    const calls: Call[] = []
    const t: Transport = async (c) => {
      calls.push(c)
      return fail(c) ? { status: 500, body: { error: { code: 'internal' } } } : { status: 200, body: { audios: [Buffer.from('ID3 sound').toString('base64')] } }
    }
    return { calls, t }
  }
  it('makes two clips of each line with one speaker, and pays for none of them twice', async () => {
    const f = folder()
    const { calls, t } = recorder()
    expect(await make(t, 'test:latest', LINES, f, () => {})).toEqual([])
    expect(calls).toHaveLength(16)
    expect(f.missing(LINES)).toEqual([])
    for (const l of LINES) {
      const mine = calls.filter((c) => JSON.stringify(c.json).includes(l.text.split(' ')[0]!) && JSON.stringify(c.json).includes(l.voice))
      expect(mine.map((c) => (c.json as { model: string }).model)).toContain('test:latest')
    }
    await make(t, 'test:latest', LINES, f, () => {})
    expect(calls).toHaveLength(16)
  })
  it('without the latest voice it changes speed, pitch and loudness', async () => {
    const { calls, t } = recorder()
    await make(t, '', LINES.slice(0, 1), folder(), () => {})
    const [a, b] = calls.map((c) => c.json as { model: string; pace?: number })
    expect(a!.model).toBe(b!.model)
    expect(a!.pace).not.toBe(b!.pace)
  })
  it('makes the clips of a changed line again, and never touches clips somebody brought along', async () => {
    const f = folder()
    const [one, two] = [LINES[0]!, LINES[1]!]
    writeFileSync(join(f.dir, `${two.id}.a.wav`), 'their own')
    const { calls, t } = recorder()
    await make(t, 'test:latest', [one, two], f, () => {})
    expect(calls).toHaveLength(3)
    // Another feeling changes the performed clip only. Other words change both.
    await make(t, 'test:latest', [{ ...one, feeling: 'whisper' }, { ...two, feeling: 'whisper' }], f, () => {})
    expect(calls).toHaveLength(4)
    await make(t, 'test:latest', [{ ...one, feeling: 'whisper', text: 'और कुछ' }], f, () => {})
    expect(calls).toHaveLength(6)
    expect(readFileSync(join(f.dir, `${two.id}.a.wav`), 'utf8')).toBe('their own')
  })
  it('lists a clip that failed instead of hiding it', async () => {
    const said: string[] = []
    const { t } = recorder((c) => (c.json as { model: string }).model === 'test:latest')
    const failed = await make(t, 'test:latest', LINES.slice(0, 2), folder(), (s) => said.push(s))
    expect(failed).toEqual(['a1.a', 'a2.a'])
    expect(said.filter((s) => s.includes('FAILED'))).toHaveLength(2)
  })
  it('refuses what the voices cannot take before paying', () => {
    const wrong = unfit([{ id: 'x', text: 'Hi', lang: 'fr-FR', feeling: 'bored', voice: '' }])
    expect(wrong).toHaveLength(3)
    expect(wrong[0]).toContain('angry, sad, laugh, whisper')
  })
})

describe('the blind page', () => {
  const filled = (lines: Line[]): Folder => {
    const f = folder()
    for (const l of lines) for (const s of ['a', 'b']) writeFileSync(join(f.dir, `${l.id}.${s}.mp3`), `${l.id}.${s}`)
    return f
  }
  const post = (port: number, path: string, body: unknown) => fetch(`http://localhost:${port}${path}`, { method: 'POST', body: JSON.stringify(body) })
  const person = (n: number) => `listener-number-${n}`

  it('five listeners give exactly the table we expect', async () => {
    const f = filled(LINES)
    const port = await start(pages(LINES, f))
    for (let n = 0; n < 5; n++) {
      const seat = (await (await post(port, '/start', { person: person(n), understands: true })).json()) as { rounds: string[]; feelings: string[] }
      expect(seat.rounds).toHaveLength(8)
      for (const round of seat.rounds) expect(round).toMatch(/^[0-9a-f]{20}$/)
      for (const round of seat.rounds) {
        // The test clips say what they are, so these listeners can be right about side a and always say "sad" to side b.
        const [id, side] = (await (await fetch(`http://localhost:${port}/clip/${round}`)).text()).split('.')
        const heard = side === 'a' ? LINES.find((l) => l.id === id)!.feeling : 'sad'
        expect((await post(port, '/guess', { round, heard, heardMs: 900 })).status).toBe(204)
      }
    }
    const r = report(LINES, f.seats(), f.answers())
    expect(r.listeners).toBe(5)
    expect(r.a).toEqual({ right: 20, total: 20 })
    expect(r.b).toEqual({ right: 5, total: 20 })
    expect(r.byFeeling.map((x) => [x.feeling, x.b.right, x.b.total])).toEqual([['angry', 0, 5], ['sad', 5, 5], ['laugh', 0, 5], ['whisper', 0, 5]])
    expect(r.verdict).toBe('NOT ENOUGH')
    expect(asText(r, 0.6)).toContain('20 of 20, 100%')
  })

  it('goes on after a restart and counts each line once', async () => {
    const f = filled(LINES)
    const first = await start(pages(LINES, f))
    expect((await post(first, '/start', { person: person(1) })).status).toBe(204)
    const { rounds } = (await (await post(first, '/start', { person: person(1), understands: true })).json()) as { rounds: string[] }
    await post(first, '/guess', { round: rounds[0], heard: 'sad' })
    await post(first, '/guess', { round: rounds[0], heard: 'angry' })
    const second = await start(pages(LINES, f), first + 1)
    const again = (await (await post(second, '/start', { person: person(1) })).json()) as { rounds: string[] }
    expect(again.rounds).toEqual(rounds.slice(1))
    expect(f.answers().map((a) => a.heard)).toEqual(['sad'])
    expect(f.seats()).toHaveLength(1)
  })

  it('gives a phone the part of a sound it asks for', async () => {
    const port = await start(pages(LINES, filled(LINES)))
    const { rounds } = (await (await post(port, '/start', { person: person(1), understands: true })).json()) as { rounds: string[] }
    const ask = (range: string) => fetch(`http://localhost:${port}/clip/${rounds[0]}`, { headers: { range } })
    const whole = await (await fetch(`http://localhost:${port}/clip/${rounds[0]}`)).text()
    for (const [range, text, says] of [['bytes=0-1', whole.slice(0, 2), 'bytes 0-1/4'], ['bytes=1-', whole.slice(1), 'bytes 1-3/4'], ['bytes=-2', whole.slice(-2), 'bytes 2-3/4'], ['bytes=0-999', whole, 'bytes 0-3/4']]) {
      const part = await ask(range!)
      expect([part.status, part.headers.get('content-range'), await part.text()]).toEqual([206, says, text])
    }
    expect((await ask('bytes=9-')).status).toBe(416)
  })

  it('takes nothing it does not know and shows no file it should not', async () => {
    const port = await start(pages(LINES, filled(LINES)))
    expect((await post(port, '/guess', { round: 'made-up', heard: 'sad' })).status).toBe(400)
    expect((await post(port, '/start', { person: 'x', understands: true })).status).toBe(400)
    expect((await post(port, '/start', 'x'.repeat(20_000))).status).toBe(400)
    for (const path of ['/clip/a1.a', '/secret.txt', '/clip/..%2Fsecret.txt', '/answers.jsonl']) expect((await fetch(`http://localhost:${port}${path}`)).status).toBe(404)
    expect(await (await fetch(`http://localhost:${port}/`)).text()).toContain('What feeling do you hear?')
  })

  it('takes the next port when one is in use', async () => {
    const busy = createServer()
    const port = await start(busy)
    expect(await start(createServer(), port)).toBe(port + 1)
  })
})

describe('the report', () => {
  const seats: Seat[] = [0, 1, 2, 3].map((seat) => ({ seat, person: `p${seat}`, understands: seat !== 2 }))
  const all = (seat: number, heard: (l: Line) => string) => LINES.map((l) => ({ person: `p${seat}`, id: l.id, side: sideFor(LINES, seat, l.id), feeling: l.feeling, heard: heard(l), heardMs: 900 }))
  it('leaves out people who stopped early or do not know the language', () => {
    const r = report(LINES, seats, [...all(0, (l) => l.feeling), ...all(1, (l) => l.feeling).slice(0, 5), ...all(2, () => 'sad'), ...all(3, () => 'laugh')])
    expect([r.listeners, r.leftOut]).toEqual([2, 2])
    expect(r.a.total + r.b.total).toBe(16)
    expect(r.byFeeling.find((x) => x.feeling === 'angry')!.insteadA).toEqual([['laugh', 1]])
  })
  it('does not count answers to a line that was taken out or given another feeling', () => {
    const answers = [...all(0, (l) => l.feeling), ...all(1, (l) => l.feeling)]
    const fewer = LINES.slice(0, -1)
    expect(report(fewer, seats.slice(0, 2), answers).a.total + report(fewer, seats.slice(0, 2), answers).b.total).toBe(14)
    const other = LINES.map((l, i) => (i ? l : { ...l, feeling: l.feeling === 'sad' ? 'angry' : 'sad' }))
    expect(report(other, seats.slice(0, 2), answers).listeners).toBe(0)
  })
  it('gives a verdict at the mark that was set before the test', () => {
    const many = Array.from({ length: 16 }, (_, seat): Seat => ({ seat, person: `p${seat}`, understands: true }))
    // Side a: three of four feelings are heard right. Side b: none.
    const answers = many.flatMap((s) => all(s.seat, () => '').map((x) => ({ ...x, heard: x.side === 'a' && x.feeling !== 'sad' ? x.feeling : x.feeling === 'laugh' ? 'sad' : 'laugh' })))
    expect(report(LINES, many, answers, 0.6).verdict).toBe('GO')
    expect(report(LINES, many, answers, 0.8).verdict).toBe('NO-GO')
  })
})
