import type { Sound as Clip } from '../shared/types.ts'

const PER_SECOND = 60
let context: AudioContext | undefined
let current: Playing | undefined
/** From the tap on the microphone until the tape stops. */
let taping = false

function audio(): AudioContext {
  context ??= new AudioContext()
  return context
}

type SoundMode = 'playback' | 'play-and-record'
/** On an iPhone this plays even when the side switch is on silent. */
function mode(type: SoundMode): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = type
}

/** Call from a tap. Phones keep sound off until then. */
export function wake(): void {
  if (!taping) mode('playback')
  const a = audio()
  if (a.state !== 'running') void a.resume()
}

export type Playing = {
  /** Loudness now, from 0 to 1, measured against this clip's own loudest moment. */
  level(): number
  seconds(): number
  over(): boolean
  done: Promise<boolean>
  stop(): void
}

export class Loaded {
  readonly seconds: number
  readonly buffer: AudioBuffer
  private readonly shape: Float32Array
  constructor(buffer: AudioBuffer) {
    this.buffer = buffer
    this.seconds = buffer.duration
    this.shape = envelope(buffer)
  }

  /** Loudness at a moment of the clip, from 0 to 1. */
  levelAt(seconds: number): number {
    return this.shape[Math.floor(seconds * PER_SECOND)] ?? 0
  }

  /** Starts this clip and stops any other. */
  play(): Playing {
    current?.stop()
    const a = audio()
    const source = a.createBufferSource()
    source.buffer = this.buffer
    source.connect(a.destination)
    const began = a.currentTime
    let over = false
    let finish: (whole: boolean) => void
    const done = new Promise<boolean>((r) => (finish = r))
    const end = (whole: boolean) => {
      if (over) return
      over = true
      if (current === playing) current = undefined
      finish(whole)
    }
    source.onended = () => end(true)
    const seconds = () => Math.max(0, a.currentTime - began - (a.outputLatency || 0))
    const playing: Playing = {
      level: () => (over ? 0 : this.levelAt(seconds())),
      seconds,
      over: () => over,
      done,
      stop: () => {
        end(false)
        try {
          source.stop()
        } catch {
          // It had already ended.
        }
      },
    }
    source.start()
    current = playing
    return playing
  }
}

export const hush = (): void => current?.stop()
/** The page may speak now: someone has touched it, nothing plays, and nobody is being recorded. */
export const isQuiet = (): boolean => context?.state === 'running' && !current && !taping

function envelope(buffer: AudioBuffer): Float32Array {
  const data = buffer.getChannelData(0)
  const size = Math.floor(buffer.sampleRate / PER_SECOND)
  const out = new Float32Array(Math.ceil(data.length / size))
  let peak = 0
  for (let i = 0; i < out.length; i++) {
    let sum = 0
    const end = Math.min(data.length, (i + 1) * size)
    for (let j = i * size; j < end; j++) sum += data[j]! * data[j]!
    out[i] = Math.sqrt(sum / Math.max(1, end - i * size))
    peak = Math.max(peak, out[i]!)
  }
  let soft = 0
  for (let i = 0; i < out.length; i++) {
    const v = peak > 0 ? out[i]! / peak : 0
    soft = v > soft ? soft * 0.35 + v * 0.65 : soft * 0.78 + v * 0.22
    out[i] = soft
  }
  return out
}

const bytesOf = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer
const files = new Map<string, Promise<Loaded>>()

/** Works before the first tap, because it does not open the speaker. */
export async function decode(data: ArrayBuffer): Promise<Loaded> {
  return new Loaded(await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(data))
}

export const loadClip = (clip: Clip): Promise<Loaded> => decode(bytesOf(clip.b64))

/** A stored clip, fetched once. */
export function loadFile(url: string): Promise<Loaded> {
  let file = files.get(url)
  if (!file) {
    file = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`no sound at ${url}`))))
      .then(decode)
    file.catch(() => files.delete(url))
    files.set(url, file)
  }
  return file
}

// ---------- the microphone ----------

export type Recording = { clip: Clip; seconds: number }
export type Recorder = { level(): number; stop(): void; result: Promise<Recording | null> }

const LONGEST = 15
const QUIET_ENDS_AFTER = 1.2
/** Somebody who thinks of what to say next is not done yet. */
export const MESSAGE = { longest: 20, quiet: 2.6 }

/** Records until she stops talking, someone taps, or fifteen seconds pass. A message has longer. Gives a 16 kHz WAV every phone can play. */
export async function record({ longest, quiet } = { longest: LONGEST, quiet: QUIET_ENDS_AFTER }): Promise<Recorder> {
  hush()
  taping = true
  mode('play-and-record')
  const a = audio()
  let mic: MediaStream
  try {
    await a.resume()
    mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
  } catch (e) {
    taping = false
    throw e
  }
  const source = a.createMediaStreamSource(mic)
  const ear = a.createAnalyser()
  ear.fftSize = 1024
  source.connect(ear)
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t))
  const tape = new MediaRecorder(mic, type ? { mimeType: type } : {})
  const parts: Blob[] = []
  tape.ondataavailable = (e) => void parts.push(e.data)

  const wave = new Float32Array(ear.fftSize)
  let level = 0
  let heard = false
  let quietSince = 0
  const began = performance.now()
  const watch = setInterval(() => {
    ear.getFloatTimeDomainData(wave)
    level = Math.min(1, Math.sqrt(wave.reduce((s, v) => s + v * v, 0) / wave.length) * 9)
    const now = (performance.now() - began) / 1000
    if (level > 0.16) {
      heard = true
      quietSince = now
    }
    if (now >= longest || (heard && now - quietSince > quiet)) stop()
  }, 50)
  const stop = () => {
    clearInterval(watch)
    if (tape.state !== 'inactive') tape.stop()
  }
  const result = new Promise<Recording | null>((resolve) => {
    tape.onstop = async () => {
      mic.getTracks().forEach((t) => t.stop())
      taping = false
      mode('playback')
      source.disconnect()
      const seconds = (performance.now() - began) / 1000
      if (seconds < 0.4) return resolve(null)
      try {
        resolve({ clip: await toWav(await new Blob(parts).arrayBuffer()), seconds })
      } catch {
        resolve(null)
      }
    }
  })
  tape.start()
  return { level: () => level, stop, result }
}

async function toWav(data: ArrayBuffer): Promise<Clip> {
  const RATE = 16_000
  const heard = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(data)
  const desk = new OfflineAudioContext(1, Math.max(1, Math.ceil(heard.duration * RATE)), RATE)
  const source = desk.createBufferSource()
  source.buffer = heard
  source.connect(desk.destination)
  source.start()
  const samples = (await desk.startRendering()).getChannelData(0)
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const tag = (at: number, s: string) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)))
  tag(0, 'RIFF'); out.setUint32(4, 36 + samples.length * 2, true); tag(8, 'WAVEfmt ')
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true)
  out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true)
  tag(36, 'data'); out.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  let s = ''
  const bytes = new Uint8Array(out.buffer)
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return { mime: 'audio/wav', b64: btoa(s) }
}
