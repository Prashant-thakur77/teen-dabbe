import { lessMotion } from '../ui/motion.ts'

let until = 0

/** The page is moving itself and not the reader, so the bar keeps out of the way. */
export const movesItself = (): boolean => performance.now() < until

/** Brings something to the top of the window. How far below it stops is its scroll-margin. */
export function moveTo(el: Element | null) {
  until = performance.now() + 900
  el?.scrollIntoView({ block: 'start', behavior: lessMotion() ? 'auto' : 'smooth' })
}
