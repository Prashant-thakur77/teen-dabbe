import { useEffect, useRef, useState } from 'react'

/** True once the element has come into sight. Things that move on arrival wait for this; with less motion asked for, they are simply there. */
export function useSeen<T extends Element>(share = 0.3) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const el = ref.current
    if (seen || !el) return
    const sight = new IntersectionObserver(([e]) => e?.isIntersecting && setSeen(true), { threshold: share })
    sight.observe(el)
    return () => sight.disconnect()
  }, [seen, share])
  return [ref, seen] as const
}
