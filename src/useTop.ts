import { useEffect, useRef } from 'react'

/** A new step starts at the top of the page, where its drawing is. A phone would stay where the last button was. */
export function useTop(step: unknown): void {
  const seen = useRef(step)
  useEffect(() => {
    if (seen.current === step) return
    seen.current = step
    scrollTo(0, 0)
  }, [step])
}
