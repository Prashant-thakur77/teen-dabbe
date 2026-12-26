import { createHash } from 'node:crypto'
import { goOrNoGo, share, wilson, type Tally } from '../shared/count.ts'

/** The rules of the blind test. No files and no network here, so all of it can be tested. */
export type Line = { id: string; text: string; lang: string; feeling: string; voice: string }
export type Side = 'a' | 'b'
export type Seat = { seat: number; person: string; understands: boolean }
export type Answer = { person: string; id: string; side: Side; feeling: string; heard: string; heardMs: number }

const COLUMNS = ['id', 'text', 'lang', 'feeling', 'voice'] as const

/** Reads a CSV file with quoted cells, Windows line ends or a byte order mark. */
export function readLines(csv: string): Line[] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const text = csv.replace(/^\uFEFF/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') cell += text[++i]
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',' || c === '\n') {
      rows.at(-1)!.push(cell.trim())
      cell = ''
      if (c === '\n') rows.push([])
    } else cell += c
  }
  rows.at(-1)!.push(cell.trim())
  const [head, ...body] = rows.filter((r) => r.some(Boolean))
  const lacks = COLUMNS.filter((c) => !head?.includes(c))
  if (!head || lacks.length) throw new Error(`The first row must name these columns: ${COLUMNS.join(', ')}. Missing: ${lacks.join(', ')}.`)
  const lines = body.map((r) => Object.fromEntries(COLUMNS.map((c) => [c, r[head.indexOf(c)] ?? ''])) as Line)
  const seen = new Set<string>()
  for (const l of lines) {
    if (!/^[\w-]+$/.test(l.id)) throw new Error(`"${l.id}" cannot be an id. Use letters, numbers, - and _.`)
    if (seen.has(l.id)) throw new Error(`Two lines are called "${l.id}".`)
    if (!l.text || !l.feeling) throw new Error(`Line "${l.id}" needs a text and a feeling.`)
    seen.add(l.id)
  }
  if (feelingsOf(lines).length < 2) throw new Error('The test needs at least two feelings to choose from.')
  return lines
}

export const feelingsOf = (lines: Line[]): string[] => [...new Set(lines.map((l) => l.feeling))]

/**
 * Which side of a line this listener hears. Each line is heard once by each person, half of every feeling from each side,
 * and the next listener hears the other half.
 */
export function sideFor(lines: Line[], seat: number, id: string): Side {
  const line = lines.find((l) => l.id === id)!
  const place = lines.filter((l) => l.feeling === line.feeling).indexOf(line)
  return (seat + place + feelingsOf(lines).indexOf(line.feeling)) % 2 === 0 ? 'a' : 'b'
}

/** A name for a clip that gives away neither the line, the feeling nor the side. */
export const ticket = (secret: string, person: string, id: string): string => createHash('sha256').update(`${secret}|${person}|${id}`).digest('hex').slice(0, 20)

/** An answer counts while its line is in the file with the same feeling. A line that was taken out or changed is asked again. */
export const fits = (lines: Line[], a: Answer): boolean => lines.some((l) => l.id === a.id && l.feeling === a.feeling)

export type Report = {
  listeners: number
  /** Started and never finished, or do not understand the language. */
  leftOut: number
  chance: number
  a: Tally
  b: Tally
  byFeeling: { feeling: string; a: Tally; b: Tally; insteadA: [string, number][] }[]
  verdict: ReturnType<typeof goOrNoGo>
}

export function report(lines: Line[], seats: Seat[], answers: Answer[], mark = 0.6): Report {
  const first = new Map<string, Answer>()
  for (const x of answers.filter((a) => fits(lines, a))) if (!first.has(`${x.person}|${x.id}`)) first.set(`${x.person}|${x.id}`, x)
  const byPerson = Map.groupBy(first.values(), (x) => x.person)
  const full = seats.filter((s) => s.understands && (byPerson.get(s.person)?.length ?? 0) >= lines.length)
  const rows = full.flatMap((s) => byPerson.get(s.person)!)
  const tally = (side: Side, feeling?: string): Tally => {
    const mine = rows.filter((r) => r.side === side && (!feeling || r.feeling === feeling))
    return { right: mine.filter((r) => r.heard === r.feeling).length, total: mine.length }
  }
  const [a, b] = [tally('a'), tally('b')]
  return {
    listeners: full.length,
    leftOut: seats.length - full.length,
    chance: 1 / feelingsOf(lines).length,
    a,
    b,
    byFeeling: feelingsOf(lines).map((feeling) => ({
      feeling,
      a: tally('a', feeling),
      b: tally('b', feeling),
      insteadA: [...Map.groupBy(rows.filter((r) => r.side === 'a' && r.feeling === feeling && r.heard !== feeling), (r) => r.heard)]
        .map(([heard, all]): [string, number] => [heard, all.length])
        .sort((x, y) => y[1] - x[1]),
    })),
    verdict: goOrNoGo(a, b, mark),
  }
}

const cell = (t: Tally): string => {
  if (t.total === 0) return '-'.padEnd(26)
  const { low, high } = wilson(t.right, t.total)
  const pct = (v: number) => Math.round(v * 100)
  return `${t.right} of ${t.total}, ${pct(share(t))}% (${pct(low)} to ${pct(high)})`.padEnd(26)
}

export function asText(r: Report, mark: number, names: [string, string] = ['performed', 'plain']): string {
  const wide = Math.max(8, ...r.byFeeling.map((f) => f.feeling.length)) + 2
  const row = (name: string, a: string, b: string, more = '') => `${name.padEnd(wide)}${a.padEnd(28)}${b.padEnd(28)}${more}`.trimEnd()
  return [
    `${r.listeners} ${r.listeners === 1 ? 'listener' : 'listeners'} finished${r.leftOut ? `, ${r.leftOut} left out (not finished, or do not know the language)` : ''}. Guessing alone gets ${Math.round(r.chance * 100)}%.`,
    '',
    row('', names[0], names[1], 'heard instead'),
    ...r.byFeeling.map((f) => row(f.feeling, cell(f.a), cell(f.b), f.insteadA.map(([h, n]) => `${h} ${n}`).join(', '))),
    row('all', cell(r.a), cell(r.b)),
    '',
    'In brackets: with this few guesses the true share is probably between these two.',
    r.verdict === 'NOT ENOUGH'
      ? 'NOT ENOUGH guesses yet. The rule needs 60 for each voice.'
      : `${r.verdict}. The rule: ${names[0]} right at least ${Math.round(mark * 100)}% of the time, and more often than ${names[1]}.`,
  ].join('\n')
}
