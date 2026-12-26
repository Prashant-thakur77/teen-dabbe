/** True for bare MP3 frames. A piece with a header of its own would lie about its length once others follow it. */
const isBare = (b: Uint8Array): boolean => {
  if (b.length < 4 || b[0] !== 0xff || (b[1]! & 0xe0) !== 0xe0) return false
  const start = String.fromCharCode(...b.subarray(0, 64))
  return !start.includes('Xing') && !start.includes('Info')
}

/** Clips of the same voice, one after the other in one sound. Null when they cannot simply be laid end to end. */
export function joinMp3(clips: Uint8Array[]): Uint8Array | null {
  // The second and third byte carry the version, the rate and the size of a frame. Those have to agree.
  const like = (a: Uint8Array, b: Uint8Array) => a[1] === b[1] && (a[2]! & 0xfc) === (b[2]! & 0xfc)
  if (!clips.length || !clips.every((c) => isBare(c) && like(c, clips[0]!))) return null
  const all = new Uint8Array(clips.reduce((n, c) => n + c.length, 0))
  clips.reduce((at, c) => (all.set(c, at), at + c.length), 0)
  return all
}
