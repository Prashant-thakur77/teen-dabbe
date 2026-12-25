import type { Carried, Take, WordCheck } from '../shared/types.ts'
import { fromUrlSafe, hex, sha256, toUrlSafe } from './bytes.ts'

const text = new TextEncoder()

async function key(secret: string, use: 'AES-GCM' | 'HMAC'): Promise<CryptoKey> {
  const raw = await sha256(`teen-dabbe:${use}:${secret}`)
  return use === 'AES-GCM'
    ? crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
    : crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

/** Hides a value inside a token. The browser can hold it but not read it. */
export async function hide(secret: string, value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(secret, 'AES-GCM'), text.encode(JSON.stringify(value))),
  )
  const out = new Uint8Array(12 + body.length)
  out.set(iv)
  out.set(body, 12)
  return toUrlSafe(out)
}

export async function reveal<T>(secret: string, token: string): Promise<T | null> {
  try {
    const all = fromUrlSafe(token)
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: all.slice(0, 12) },
      await key(secret, 'AES-GCM'),
      all.slice(12),
    )
    return JSON.parse(new TextDecoder().decode(plain)) as T
  } catch {
    return null
  }
}

async function sign(secret: string, parts: unknown[]): Promise<string> {
  const mac = await crypto.subtle.sign('HMAC', await key(secret, 'HMAC'), text.encode(JSON.stringify(parts)))
  return toUrlSafe(new Uint8Array(mac))
}

async function genuine(secret: string, parts: unknown[], sig: string): Promise<boolean> {
  try {
    return await crypto.subtle.verify('HMAC', await key(secret, 'HMAC'), fromUrlSafe(sig), text.encode(JSON.stringify(parts)))
  } catch {
    return false
  }
}

const checkParts = (c: WordCheck) => [c.said, c.heard, c.missing, c.added, c.near ?? null, c.changed ?? null, c.clean, c.laughSounds]
const takeParts = async (t: Omit<Take, 'sig'>) => [
  'take', t.line, t.lang, t.face, t.voice, t.arm, t.clip.mime, hex(await sha256(t.clip.b64)),
  checkParts(t.check), t.beats ?? null, t.requestId ?? null, t.takes, t.ms,
]
const carriedParts = (c: Omit<Carried, 'sig'>, original: string) => ['carried', original, c.lang, c.line, c.guard.by, c.guard.adds, c.guard.loses, c.guard.passed, c.take?.sig ?? null]

export async function sealTake(secret: string, take: Omit<Take, 'sig'>): Promise<Take> {
  return { ...take, sig: await sign(secret, await takeParts(take)) }
}
export async function isOurTake(secret: string, take: Take): Promise<boolean> {
  return genuine(secret, await takeParts(take), take.sig)
}
/** Only what was sealed goes on. Anything else a browser added stays outside. */
export const bare = ({ line, lang, face, voice, arm, clip, check: c, beats, requestId, takes, ms, sig }: Take): Take => ({
  line, lang, face, voice, arm, clip: { mime: clip.mime, b64: clip.b64 },
  check: { said: c.said, heard: c.heard, missing: c.missing, added: c.added, ...(c.near ? { near: c.near } : {}), ...(c.changed ? { changed: c.changed } : {}), clean: c.clean, laughSounds: c.laughSounds },
  ...(beats ? { beats } : {}), ...(requestId ? { requestId } : {}), takes, ms, sig,
})
export const bareCarried = ({ lang, line, guard: { by, adds, loses, passed }, take, sig }: Carried): Carried => ({ lang, line, guard: { by, adds, loses, passed }, take: take && bare(take), sig })

export async function sealCarried(secret: string, original: string, c: Omit<Carried, 'sig'>): Promise<Carried> {
  return { ...c, sig: await sign(secret, carriedParts(c, original)) }
}
export async function isOurCarried(secret: string, original: string, c: Carried): Promise<boolean> {
  return (c.take === null || (await isOurTake(secret, c.take))) && genuine(secret, carriedParts(c, original), c.sig)
}
