/** What this browser has heard in the ear game, so no line comes twice. No name, no account. */
type Ear = { player: string; seen: string[] }
const KEY = 'td.ear.v1'

export function myEar(): Ear {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Ear | null
    if (kept?.player && Array.isArray(kept.seen)) return kept
  } catch {
    // Starts fresh below.
  }
  const fresh = { player: crypto.randomUUID(), seen: [] }
  keep(fresh)
  return fresh
}

const keep = (ear: Ear) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(ear))
  } catch {
    // Without storage a line may come twice. The server still counts it once for each player.
  }
}

export function markHeard(line: string): void {
  const ear = myEar()
  if (!ear.seen.includes(line)) keep({ ...ear, seen: [...ear.seen, line] })
}
