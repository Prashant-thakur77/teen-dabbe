import type { Names } from '../../shared/names.ts'
import type { Loaded } from '../sound.ts'
import { HIGH, painter, ready, WIDE, type Words } from './draw.ts'
import { writeMp4, type Sample } from './mp4.ts'
import { PER_SECOND, plan, type FilmBox } from './plan.ts'

const RATE = 48_000
const PICTURE = [
  { codec: 'avc1.42E01F' },
  { codec: 'avc1.42001F' },
  { codec: 'avc1.4D401F', latencyMode: 'realtime' as const },
].map((c): VideoEncoderConfig => ({ width: WIDE, height: HIGH, framerate: PER_SECOND, bitrate: 1_800_000, avc: { format: 'avc' }, ...c }))
const SOUND = [
  { kind: 'aac' as const, packet: 1024, skip: 1024, config: { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 1, bitrate: 96_000 } },
  { kind: 'opus' as const, packet: 960, skip: 312, config: { codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 64_000 } },
]

type Tools = { picture: VideoEncoderConfig; sound: (typeof SOUND)[number] }
let tools: Promise<Tools | null> | undefined

/** What this browser can make a film with, or nothing. Then there is no button for it. */
export function filmTools(): Promise<Tools | null> {
  return (tools ??= (async () => {
    if (!('VideoEncoder' in window) || !('AudioEncoder' in window)) return null
    const first = async <T>(all: readonly T[], can: (one: T) => Promise<{ supported?: boolean }>) => {
      for (const one of all) if ((await can(one).catch(() => ({ supported: false }))).supported) return one
      return null
    }
    const picture = await first(PICTURE, (c) => VideoEncoder.isConfigSupported(c))
    const sound = await first(SOUND, (s) => AudioEncoder.isConfigSupported(s.config))
    return picture && sound ? { picture, sound } : null
  })())
}

export type Scene = Omit<FilmBox, 'seconds'> & { clip: Loaded | null }
type Options = { names?: Names | undefined; words: Words; onPart(done: number): void; signal: AbortSignal }

/** The whole comic as one MP4, made on this device from what is already on the page. */
export async function makeFilm(scenes: Scene[], { names, words, onPart, signal }: Options): Promise<File> {
  const can = await filmTools()
  if (!can) throw new Error('no film here')
  const boxes = scenes.map(({ clip, ...s }) => ({ ...s, seconds: clip?.seconds ?? 0, level: (at: number) => clip?.levelAt(at) ?? 0 }))
  const times = plan(boxes)
  const letters = getComputedStyle(document.body).fontFamily
  // A canvas does not wait for letters. They have to be here before the first frame.
  const seen = [...scenes.map((s) => s.line ?? ''), ...Object.values(words), names?.from ?? '', names?.to ?? ''].join(' ')
  await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${letters}`, seen).catch(() => [])))

  const desk = document.createElement('canvas')
  desk.width = WIDE
  desk.height = HIGH
  const paintAt = painter(desk.getContext('2d', { alpha: false })!, await ready(boxes), times, { letters, names, words })

  const [picture, sound] = [await pictures(desk, paintAt, times.seconds, can.picture, onPart, signal), await sounds(scenes, times, can.sound)]
  const bytes = writeMp4(
    { width: WIDE, height: HIGH, perSecond: PER_SECOND, ...picture },
    { codec: can.sound.kind, rate: RATE, packet: can.sound.packet, skip: can.sound.skip, samples: sound },
  )
  return new File([bytes as Uint8Array<ArrayBuffer>], 'teen-dabbe.mp4', { type: 'video/mp4' })
}

async function pictures(desk: HTMLCanvasElement, paintAt: (t: number) => Promise<void>, seconds: number, config: VideoEncoderConfig, onPart: (done: number) => void, signal: AbortSignal) {
  const samples: Sample[] = []
  let setup: Uint8Array | undefined
  let broke: DOMException | undefined
  const encoder = new VideoEncoder({
    output: (chunk, about) => {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, key: chunk.type === 'key' })
      if (about?.decoderConfig?.description) setup = copy(about.decoderConfig.description)
    },
    error: (e) => (broke = e),
  })
  try {
    encoder.configure(config)
    const frames = Math.ceil(seconds * PER_SECOND)
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      if (broke) throw broke
      await paintAt(i / PER_SECOND)
      const frame = new VideoFrame(desk, { timestamp: Math.round((i / PER_SECOND) * 1e6), duration: Math.round(1e6 / PER_SECOND) })
      encoder.encode(frame, { keyFrame: i % (PER_SECOND * 2) === 0 })
      frame.close()
      if (i % 6 === 0) onPart(i / frames)
      // Lets the page breathe, and the encoder catch up.
      do await new Promise((r) => setTimeout(r))
      while (encoder.encodeQueueSize > 6 && !broke)
    }
    await encoder.flush()
    if (broke || !setup) throw broke ?? new Error('no picture')
    onPart(1)
    return { samples, setup }
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}

async function sounds(scenes: Scene[], times: ReturnType<typeof plan>, { config }: (typeof SOUND)[number]): Promise<Sample[]> {
  const mix = new OfflineAudioContext(1, Math.ceil(times.seconds * RATE), RATE)
  scenes.forEach(({ clip }, i) => {
    if (!clip) return
    const source = mix.createBufferSource()
    source.buffer = clip.buffer
    source.connect(mix.destination)
    source.start(times.cues[i]!.voice)
  })
  const wave = (await mix.startRendering()).getChannelData(0)
  const samples: Sample[] = []
  let broke: DOMException | undefined
  const encoder = new AudioEncoder({
    output: (chunk) => {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, key: true })
    },
    error: (e) => (broke = e),
  })
  encoder.configure(config)
  const each = RATE / 10
  for (let at = 0; at < wave.length; at += each) {
    const data = wave.slice(at, at + each)
    const part = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfChannels: 1, numberOfFrames: data.length, timestamp: Math.round((at / RATE) * 1e6), data })
    encoder.encode(part)
    part.close()
  }
  await encoder.flush()
  encoder.close()
  if (broke) throw broke
  return samples
}

const copy = (from: AllowSharedBufferSource): Uint8Array =>
  ArrayBuffer.isView(from) ? new Uint8Array(from.buffer as ArrayBuffer, from.byteOffset, from.byteLength).slice() : new Uint8Array(from as ArrayBuffer).slice()
