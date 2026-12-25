/** Writes finished video and sound into one MP4 with its index at the front, the kind every phone and messenger opens. */

export type Sample = { data: Uint8Array; key: boolean }
export type VideoTrack = { width: number; height: number; perSecond: number; samples: Sample[]; /** The decoder's own set-up, from the encoder. */ setup: Uint8Array }
export type SoundTrack = { codec: 'aac' | 'opus'; rate: number; /** Sound samples in one packet. */ packet: number; samples: Sample[]; /** Samples at the start that a player throws away. */ skip: number }

type Part = Uint8Array | string | Part[]

const bytes = (...n: number[]) => Uint8Array.from(n)
const u16 = (n: number) => bytes(n >>> 8, n)
const u32 = (n: number) => bytes(n >>> 24, n >>> 16, n >>> 8, n)
const zeros = (n: number) => new Uint8Array(n)
const text = new TextEncoder()

function flat(part: Part): Uint8Array {
  if (typeof part === 'string') return text.encode(part)
  if (part instanceof Uint8Array) return part
  const all = part.map(flat)
  const out = new Uint8Array(all.reduce((n, a) => n + a.length, 0))
  let at = 0
  for (const a of all) {
    out.set(a, at)
    at += a.length
  }
  return out
}
const box = (name: string, ...parts: Part[]): Uint8Array => {
  const body = flat(parts)
  return flat([u32(body.length + 8), name, body])
}
/** A box that starts with its version and flags. */
const full = (name: string, flags: number, ...parts: Part[]) => box(name, u32(flags), ...parts)
const list = (name: string, rows: Part[]) => full(name, 0, u32(rows.length), rows)

const MATRIX = [u32(0x10000), zeros(12), u32(0x10000), zeros(12), u32(0x40000000)]
/** All times of the film as a whole are in thousandths of a second. */
const FILM_SCALE = 1000

type Plan = { sound: boolean; scale: number; step: number; samples: Sample[]; entry: Uint8Array; width: number; height: number; skip: number }

/** Sound and picture take turns in the file, half a second each, so it can play while it loads. */
function turns({ samples, scale, step }: Plan): Sample[][] {
  const each = Math.max(1, Math.round(scale / step / 2))
  return Array.from({ length: Math.ceil(samples.length / each) }, (_, i) => samples.slice(i * each, (i + 1) * each))
}

function trackBox(p: Plan, id: number, chunks: Sample[][], places: number[]): Uint8Array {
  const length = p.samples.length * p.step
  const shown = Math.round(((length - p.skip) / p.scale) * FILM_SCALE)
  const keys = p.samples.flatMap((s, i) => (s.key ? [u32(i + 1)] : []))
  const table = box(
    'stbl',
    full('stsd', 0, u32(1), p.entry),
    list('stts', [[u32(p.samples.length), u32(p.step)]]),
    ...(p.sound ? [] : [list('stss', keys)]),
    list('stsc', chunks.flatMap((c, i) => (i > 0 && c.length === chunks[i - 1]!.length ? [] : [[u32(i + 1), u32(c.length), u32(1)]]))),
    full('stsz', 0, u32(0), u32(p.samples.length), p.samples.map((s) => u32(s.data.length))),
    list('stco', places.map(u32)),
  )
  return box(
    'trak',
    full('tkhd', 3, zeros(8), u32(id), zeros(4), u32(shown), zeros(8), zeros(4), u16(p.sound ? 0x100 : 0), zeros(2), MATRIX, u32(p.width * 65536), u32(p.height * 65536)),
    ...(p.skip ? [box('edts', full('elst', 0, u32(1), u32(shown), u32(p.skip), u32(0x10000)))] : []),
    box(
      'mdia',
      full('mdhd', 0, zeros(8), u32(p.scale), u32(length), u16(0x55c4), zeros(2)),
      full('hdlr', 0, zeros(4), p.sound ? 'soun' : 'vide', zeros(12), p.sound ? 'Sound\0' : 'Picture\0'),
      box('minf', p.sound ? full('smhd', 0, zeros(4)) : full('vmhd', 1, zeros(8)), box('dinf', full('dref', 0, u32(1), full('url ', 1))), table),
    ),
  )
}

function videoEntry({ width, height, setup }: VideoTrack): Uint8Array {
  return box('avc1', zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), zeros(4), u16(1), zeros(32), u16(24), u16(0xffff), box('avcC', setup))
}

const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000]

function soundEntry({ codec, rate, skip }: SoundTrack): Uint8Array {
  const head = [zeros(6), u16(1), zeros(8), u16(1), u16(16), zeros(4), u32(rate * 65536)]
  if (codec === 'opus') return box('Opus', head, box('dOps', bytes(0, 1), u16(skip), u32(rate), u16(0), bytes(0)))
  const tag = (id: number, ...parts: Part[]) => {
    const body = flat(parts)
    return flat([bytes(id, body.length), body])
  }
  // Plain AAC, one channel: five bits for the kind, four for the rate, four for the channels.
  const kind = (2 << 11) | (RATES.indexOf(rate) << 7) | (1 << 3)
  return box('mp4a', head, full('esds', 0, tag(3, u16(1), bytes(0), tag(4, bytes(0x40, 0x15, 0, 0, 0), zeros(8), tag(5, u16(kind))), tag(6, bytes(2)))))
}

export function writeMp4(video: VideoTrack, sound: SoundTrack): Uint8Array {
  const plans: Plan[] = [
    { sound: false, scale: video.perSecond * 1000, step: 1000, samples: video.samples, entry: videoEntry(video), width: video.width, height: video.height, skip: 0 },
    { sound: true, scale: sound.rate, step: sound.packet, samples: sound.samples, entry: soundEntry(sound), width: 0, height: 0, skip: sound.skip },
  ]
  const chunks = plans.map(turns)
  const head = box('ftyp', 'isom', u32(0x200), 'isomiso2avc1mp41')
  const lasts = Math.max(...plans.map((p) => ((p.samples.length * p.step - p.skip) / p.scale) * FILM_SCALE))
  const index = (from: number): Uint8Array => {
    const places: number[][] = [[], []]
    let at = from
    for (let turn = 0; turn < Math.max(...chunks.map((c) => c.length)); turn++) {
      chunks.forEach((c, i) => {
        if (!c[turn]) return
        places[i]!.push(at)
        at += c[turn]!.reduce((n, s) => n + s.data.length, 0)
      })
    }
    return box(
      'moov',
      full('mvhd', 0, zeros(8), u32(FILM_SCALE), u32(Math.round(lasts)), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(3)),
      plans.map((p, i) => trackBox(p, i + 1, chunks[i]!, places[i]!)),
    )
  }
  // The index says where each part lies, and its own length moves them. So it is written twice.
  const moov = index(head.length + index(0).length + 8)
  const body: Part[] = []
  for (let turn = 0; turn < Math.max(...chunks.map((c) => c.length)); turn++) for (const c of chunks) if (c[turn]) body.push(c[turn]!.map((s) => s.data))
  return flat([head, moov, box('mdat', body)])
}
