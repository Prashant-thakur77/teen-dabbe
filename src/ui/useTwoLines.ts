import { useLayoutEffect, type RefObject } from 'react'

/** Smaller first, then narrower. Never under 28 pixels: he may read without his glasses. */
const TRIES = [[1, ''], [0.9, '108%'], [0.86, '98%'], [0.8, '88%'], [0.74, '78%']] as const
const LEAST = 28

/** A line that was acted keeps to two lines, in whatever script it is printed. */
export function useTwoLines(ref: RefObject<HTMLElement | null>, line: string, on: boolean) {
  useLayoutEffect(() => {
    const p = ref.current
    if (!on || !p) return
    const fit = () => {
      p.style.fontSize = p.style.fontStretch = ''
      const full = parseFloat(getComputedStyle(p).fontSize)
      for (const [k, stretch] of TRIES) {
        p.style.fontSize = k === 1 ? '' : `${Math.max(Math.min(LEAST, full), full * k)}px`
        p.style.fontStretch = stretch
        const high = parseFloat(getComputedStyle(p).lineHeight)
        if (p.offsetHeight < high * 2.5) return
      }
    }
    fit()
    let there = true
    void document.fonts?.ready.then(() => there && fit())
    addEventListener('resize', fit)
    return () => {
      there = false
      removeEventListener('resize', fit)
    }
  }, [ref, line, on])
}
