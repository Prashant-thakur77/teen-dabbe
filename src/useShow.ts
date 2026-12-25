import { useEffect, useRef, useState } from 'react'
import type { Loaded } from './sound.ts'
import { usePlayer } from './usePlayer.ts'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const SILENT = 1400
const BETWEEN = 450

/** Plays the boxes of a comic one after another. A silent one is looked at for a moment. */
export function useShow(sounds: () => (Promise<Loaded> | null)[]) {
  const { playing, play, stop: quiet } = usePlayer()
  /** The box that is on. */
  const [now, setNow] = useState<number | null>(null)
  /** How often the whole comic was seen to its end. Each time everybody takes a bow. */
  const [ends, setEnds] = useState(0)
  const running = useRef(0)
  useEffect(() => () => void running.current++, [])

  const show = async (from = 0, only = false) => {
    const mine = ++running.current
    const all = sounds()
    for (let i = from; i < all.length; i++) {
      const sound = all[i]
      setNow(i)
      const whole = sound ? await play(sound).catch(() => false) : (await wait(SILENT), true)
      if (mine !== running.current) return
      if (!whole || only) break
      if (i === all.length - 1) setEnds((n) => n + 1)
      await wait(BETWEEN)
      if (mine !== running.current) return
    }
    setNow(null)
  }
  const stop = () => {
    running.current++
    quiet()
    setNow(null)
  }
  return { now, ends, playing, play, show, stop }
}
