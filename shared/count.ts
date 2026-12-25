export type Range = { low: number; high: number }

/** 95% Wilson interval for `right` out of `total`. */
export function wilson(right: number, total: number): Range {
  if (total === 0) return { low: 0, high: 1 }
  const z = 1.959964
  const p = right / total
  const z2 = z * z
  const middle = p + z2 / (2 * total)
  const spread = z * Math.sqrt((p * (1 - p) + z2 / (4 * total)) / total)
  const scale = 1 + z2 / total
  return { low: Math.max(0, (middle - spread) / scale), high: Math.min(1, (middle + spread) / scale) }
}

export type Tally = { right: number; total: number }
export const share = (t: Tally): number => (t.total === 0 ? 0 : t.right / t.total)

/** The rule fixed before the listening test: 6 in 10 with the performed voice, and more than the plain one. */
export function goOrNoGo(performed: Tally, plain: Tally, mark = 0.6): 'GO' | 'NO-GO' | 'NOT ENOUGH' {
  if (performed.total < 60 || plain.total < 60) return 'NOT ENOUGH'
  return share(performed) >= mark && share(performed) > share(plain) ? 'GO' : 'NO-GO'
}
