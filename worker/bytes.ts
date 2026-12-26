const text = new TextEncoder()

/** Built into the Workers runtime and much faster than a loop. Node, which runs the scripts, may not have them yet. */
type Quick = { toBase64?: () => string }
type QuickFrom = { fromBase64?: (b64: string) => Uint8Array<ArrayBuffer> }

export function toBase64(bytes: Uint8Array): string {
  const quick = (bytes as Quick).toBase64
  if (quick) return quick.call(bytes)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const quick = (Uint8Array as QuickFrom).fromBase64
  if (quick) return quick.call(Uint8Array, b64)
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

export const toUrlSafe = (bytes: Uint8Array): string =>
  toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export const fromUrlSafe = (s: string): Uint8Array<ArrayBuffer> => fromBase64(s.replace(/-/g, '+').replace(/_/g, '/'))

export async function sha256(data: string | Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? text.encode(data) : data))
}

export const hex = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')

export const randomId = (bytes = 16): string => toUrlSafe(crypto.getRandomValues(new Uint8Array(bytes)))
