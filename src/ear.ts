import { keep, keptJson } from './store.ts'

/** What this browser has heard in the ear game, so no line comes twice. No name, no account. */
type Ear = { player: string; seen: string[] }
const KEY = 'td.ear.v1'

export function myEar(): Ear {
  const ear = keptJson(KEY) as Ear | null
  if (ear?.player && Array.isArray(ear.seen)) return ear
  const fresh = { player: crypto.randomUUID(), seen: [] }
  keep(KEY, JSON.stringify(fresh))
  return fresh
}

export function markHeard(line: string): void {
  const ear = myEar()
  if (!ear.seen.includes(line)) keep(KEY, JSON.stringify({ ...ear, seen: [...ear.seen, line] }))
}
