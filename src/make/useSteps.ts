import { useEffect, useRef } from 'react'
import type { Box } from './draft.ts'

/** Where the maker is: which box, and which step of it. After the last box come the whole comic and the page with the link. */
type Place = { box: number; step: Box['step'] | null }

const ORDER: Box['step'][] = ['draw', 'touch', 'say', 'face', 'hear', 'done']
const isPlace = (p: unknown): p is Place => typeof p === 'object' && p !== null && typeof (p as Place).box === 'number'

/** The back button of the phone goes back one step of the comic, and leaves the page only from the first. A step she has not reached in this box is never opened by it. */
export function useSteps(at: number, step: Box['step'] | null, go: (to: Place) => void): void {
  const place = useRef<Place | null>(null)
  const byButton = useRef(false)
  const open = useRef(go)
  open.current = go
  useEffect(() => {
    const was = place.current
    if (was?.box === at && was.step === step) return
    place.current = { box: at, step }
    const state = { ...history.state, making: place.current }
    if (!was || byButton.current) history.replaceState(state, '')
    else history.pushState(state, '')
    byButton.current = false
  }, [at, step])
  useEffect(() => {
    const popped = (e: PopStateEvent) => {
      const to: unknown = e.state?.making
      const now = place.current
      if (!isPlace(to) || !now) return
      const other = to.box !== now.box
      if (!other && !(to.step && now.step && ORDER.indexOf(to.step) < ORDER.indexOf(now.step))) return
      byButton.current = true
      open.current(other ? { ...to, step: null } : to)
    }
    addEventListener('popstate', popped)
    return () => removeEventListener('popstate', popped)
  }, [])
}
