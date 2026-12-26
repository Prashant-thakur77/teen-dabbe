/** Gaps in a line up to twice this wide still close it. */
const REACH = 2

/** Everything within `by` dots of a dot that is set. */
function grown(dots: Uint8Array, size: number, by: number): Uint8Array {
  let now = dots
  for (let n = 0; n < by; n++) {
    const next = now.slice()
    for (let i = 0; i < now.length; i++) {
      if (!now[i]) continue
      const x = i % size
      if (x > 0) next[i - 1] = 1
      if (x < size - 1) next[i + 1] = 1
      if (i >= size) next[i - size] = 1
      if (i < size * (size - 1)) next[i + size] = 1
    }
    now = next
  }
  return now
}

/** The dots that the lines close in: whatever cannot be reached from the edge of the sheet. */
export function bodyOf(ink: Uint8Array, size: number): Uint8Array {
  const wall = grown(ink, size, REACH)
  const outside = new Uint8Array(size * size)
  const todo: number[] = []
  const visit = (i: number) => {
    if (outside[i] || wall[i]) return
    outside[i] = 1
    todo.push(i)
  }
  for (let k = 0; k < size; k++) for (const i of [k, size * (size - 1) + k, k * size, k * size + size - 1]) visit(i)
  while (todo.length) {
    const i = todo.pop()!
    const x = i % size
    if (x > 0) visit(i - 1)
    if (x < size - 1) visit(i + 1)
    if (i >= size) visit(i - size)
    if (i < size * (size - 1)) visit(i + size)
  }
  // The wall was made thicker than the lines, so the body is taken back by as much, and by one dot more to end under the line.
  return grown(outside, size, REACH + 1).map((v) => (v ? 0 : 1))
}
