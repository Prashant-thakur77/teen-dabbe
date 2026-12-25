import type { Carried, Take } from '../shared/types.ts'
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

const takeParts = async (t: Omit<Take, 'sig'>) => [
  'take', t.line, t.lang, t.face, t.voice, t.arm, t.clip.mime, hex(await sha256(t.clip.b64)),
  t.check.missing.length, t.check.added.length, t.beats ?? null,
]
const carriedParts = (c: Omit<Carried, 'sig'>, original: string) => ['carried', original, c.lang, c.line, c.guard, c.take?.sig ?? null]

export async function sealTake(secret: string, take: Omit<Take, 'sig'>): Promise<Take> {
  return { ...take, sig: await sign(secret, await takeParts(take)) }
}
export async function isOurTake(secret: string, take: Take): Promise<boolean> {
  return genuine(secret, await takeParts(take), take.sig)
}
export async function sealCarried(secret: string, original: string, c: Omit<Carried, 'sig'>): Promise<Carried> {
  return { ...c, sig: await sign(secret, carriedParts(c, original)) }
}
export async function isOurCarried(secret: string, original: string, c: Carried): Promise<boolean> {
  return (c.take === null || (await isOurTake(secret, c.take))) && genuine(secret, carriedParts(c, original), c.sig)
}
