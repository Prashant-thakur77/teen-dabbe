import { describe, expect, it } from 'vitest'
import { writeMp4, type Sample } from '../../src/film/mp4.ts'
import { drawnAt, litAt, plan, rows } from '../../src/film/plan.ts'

const boxOf = (seconds: number) => ({ drawing: { strokes: [] }, face: 'angry' as const, seconds, beats: [[0, 0.4], null, [0.9, 1.2]] as [number, number][] })

describe('the plan of a film', () => {
  it('gives every box its turn, and no voice starts before the one before it has ended', () => {
    const boxes = [boxOf(2), boxOf(0), boxOf(3)]
    const { title, cues, end, seconds } = plan(boxes)
    expect(cues[0]!.from).toBe(title)
    cues.forEach((c, i) => {
      expect(c.voice).toBeGreaterThan(c.from)
      expect(c.to).toBeGreaterThan(c.voice + boxes[i]!.seconds)
      expect(cues[i + 1]?.from ?? end).toBe(c.to)
    })
    expect(seconds).toBeGreaterThan(end)
  })

  it('draws first, then speaks, and lights only a word that was heard', () => {
    const box = boxOf(2)
    const cue = plan([box]).cues[0]!
    expect([drawnAt(cue, cue.from), drawnAt(cue, cue.voice), drawnAt(cue, cue.to)]).toEqual([0, 1, 1])
    expect([cue.from, cue.voice + 0.1, cue.voice + 0.7, cue.voice + 1, cue.to].map((t) => litAt(box, cue, t))).toEqual([-1, 0, -1, 2, -1])
  })

  it('breaks a line into centred rows with every word in its place', () => {
    const words = ['aaaa', 'bb', 'cccccc', 'd']
    const { placed, count } = rows(words, 80, 10, (w) => w.length * 10)
    expect(count).toBe(2)
    expect(placed.map((p) => [p.word, p.n, p.row])).toEqual([['aaaa', 0, 0], ['bb', 1, 0], ['cccccc', 2, 1], ['d', 3, 1]])
    for (const row of [0, 1]) {
      const here = placed.filter((p) => p.row === row)
      expect(here[0]!.x).toBeCloseTo(-(here.at(-1)!.x + here.at(-1)!.wide))
    }
    expect(rows(['toolongforit'], 50, 10, (w) => w.length * 10).count).toBe(1)
  })
})

/** Reads the boxes of an MP4 back. */
function boxes(file: Uint8Array, from = 0, to = file.length): { name: string; from: number; to: number }[] {
  const out = []
  const view = new DataView(file.buffer, file.byteOffset)
  for (let at = from; at < to; ) {
    const size = view.getUint32(at)
    out.push({ name: String.fromCharCode(...file.subarray(at + 4, at + 8)), from: at + 8, to: at + size })
    at += size
  }
  return out
}
function find(file: Uint8Array, path: string[]): { from: number; to: number }[] {
  let here = [{ from: 0, to: file.length }]
  for (const name of path) here = here.flatMap((b) => boxes(file, b.from, b.to).filter((x) => x.name === name))
  return here
}

describe('the MP4', () => {
  const some = (n: number, first: number): Sample[] => Array.from({ length: n }, (_, i) => ({ data: Uint8Array.from({ length: 5 + (i % 7) }, () => (first + i) % 251), key: i % 24 === 0 }))
  const picture = some(50, 1)
  const sound = some(101, 130)
  const file = writeMp4(
    { width: 720, height: 1280, perSecond: 24, samples: picture, setup: Uint8Array.of(1, 66, 224, 31) },
    { codec: 'aac', rate: 48_000, packet: 1024, skip: 1024, samples: sound },
  )
  const view = new DataView(file.buffer)

  it('has its index before its contents, so it plays while it loads', () => {
    expect(boxes(file).map((b) => b.name)).toEqual(['ftyp', 'moov', 'mdat'])
    expect(boxes(file).at(-1)!.to).toBe(file.length)
  })

  it('points at every picture and every bit of sound, in order', () => {
    const tables = find(file, ['moov', 'trak', 'mdia', 'minf', 'stbl'])
    ;[picture, sound].forEach((samples, track) => {
      const table = Object.fromEntries(boxes(file, tables[track]!.from, tables[track]!.to).map((b) => [b.name, b.from]))
      const chunks = Array.from({ length: view.getUint32(table.stco! + 4) }, (_, i) => view.getUint32(table.stco! + 8 + i * 4))
      const runs = Array.from({ length: view.getUint32(table.stsc! + 4) }, (_, i) => [view.getUint32(table.stsc! + 8 + i * 12), view.getUint32(table.stsc! + 12 + i * 12)] as const)
      const sizes = Array.from({ length: view.getUint32(table.stsz! + 8) }, (_, i) => view.getUint32(table.stsz! + 12 + i * 4))
      const found: Uint8Array[] = []
      chunks.forEach((start, c) => {
        let at = start
        const many = runs.filter(([first]) => first <= c + 1).at(-1)![1]
        for (let i = 0; i < many; i++) {
          const size = sizes[found.length]!
          found.push(file.subarray(at, at + size))
          at += size
        }
      })
      expect(found).toEqual(samples.map((s) => s.data))
    })
  })
})
