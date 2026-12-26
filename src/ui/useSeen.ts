import { useEffect, useRef, useState } from 'react'
import { lessMotion } from './motion.ts'

/** True once the element has come into sight. Things that move on arrival wait for this; with less motion asked for, they are simply there. */
export function useSeen<T extends Element>(share = 0.3) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(lessMotion)
  useEffect(() => {
    const el = ref.current
    if (seen || !el) return
    const sight = new IntersectionObserver(([e]) => e?.isIntersecting && setSeen(true), { threshold: share })
    sight.observe(el)
    return () => sight.disconnect()
  }, [seen, share])
  return [ref, seen] as const
}
