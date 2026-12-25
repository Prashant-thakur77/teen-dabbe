import { useCallback, useEffect, useRef, useState } from 'react'
import { hush, wake, type Loaded, type Playing } from './sound.ts'

/** One sound at a time. A newer tap always wins over one that is still loading. */
export function usePlayer() {
  const [playing, setPlaying] = useState<Playing | null>(null)
  const turn = useRef(0)

  useEffect(
    () => () => {
      turn.current++
      hush()
    },
    [],
  )

  /** True when the clip was heard to its end. */
  const play = useCallback(async (sound: Loaded | Promise<Loaded>): Promise<boolean> => {
    const mine = ++turn.current
    hush()
    wake()
    const clip = await sound
    if (mine !== turn.current) return false
    const now = clip.play()
    setPlaying(now)
    const whole = await now.done
    setPlaying((p) => (p === now ? null : p))
    return whole
  }, [])

  const stop = useCallback(() => {
    turn.current++
    hush()
  }, [])

  return { playing, play, stop }
}
