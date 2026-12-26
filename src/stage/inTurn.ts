const line: (() => void)[] = []
let going = false

function step(): void {
  line.shift()?.()
  going = line.length > 0
  if (going) requestAnimationFrame(step)
}

/** Several figures may draw themselves at the same time. They take turns, one stroke in each frame, so that the page keeps moving smoothly. */
export function inTurn(job: () => void): void {
  line.push(job)
  if (going) return
  going = true
  requestAnimationFrame(step)
}
