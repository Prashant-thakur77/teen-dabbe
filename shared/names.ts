/**
 * What the two of them call each other. The names travel after the # of a link, which a browser
 * never sends to a server, so we never get them.
 */
export type Names = { from: string; to: string }

const LONGEST = 24
/** One short line: no line breaks, no hidden marks that could turn the page's text around. */
export const cleanName = (s: string): string =>
  [...s.replace(/[\p{Cc}\p{Zl}\p{Zp}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trimStart()].slice(0, LONGEST).join('')

const tidy = (n: Names): Names => ({ from: cleanName(n.from).trim(), to: cleanName(n.to).trim() })
export const hasNames = (n: Names | undefined): n is Names => !!n && (!!n.from || !!n.to)

/** The part of a link after #, or nothing when both names are empty. */
export function nameTag(names: Names | undefined): string {
  if (!hasNames(names)) return ''
  const { from, to } = tidy(names)
  if (!from && !to) return ''
  const bytes = new TextEncoder().encode(JSON.stringify([from, to]))
  return `#n=${btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
}

export function namesIn(hash: string): Names | undefined {
  const packed = /^#n=([\w-]{1,400})$/.exec(hash)?.[1]
  if (!packed) return undefined
  try {
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const [from, to] = JSON.parse(new TextDecoder().decode(bytes)) as unknown[]
    const names = tidy({ from: typeof from === 'string' ? from : '', to: typeof to === 'string' ? to : '' })
    return hasNames(names) ? names : undefined
  } catch {
    return undefined
  }
}

/** "Mithi → Nani". With one name missing, the other stands alone. */
export const bothNames = ({ from, to }: Names): string => [from, to].filter(Boolean).join(' → ')
