/**
 * What this browser remembers. Where the browser keeps nothing (a private window, a strict setting, no room left),
 * it holds until the page is closed.
 */
const here = new Map<string, string>()

export function kept(key: string): string | null {
  try {
    return here.get(key) ?? localStorage.getItem(key)
  } catch {
    return null
  }
}

/** False when it only holds until the page is closed. */
export function keep(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    here.delete(key)
    return true
  } catch {
    here.set(key, value)
    return false
  }
}

export function drop(key: string): void {
  here.delete(key)
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing was kept.
  }
}

/** Something kept as JSON. Broken or missing, it is `null`. */
export function keptJson(key: string): unknown {
  try {
    return JSON.parse(kept(key) ?? 'null')
  } catch {
    return null
  }
}
