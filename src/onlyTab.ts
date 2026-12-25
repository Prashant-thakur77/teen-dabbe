import { useEffect, useState } from 'react'

const NAME = 'td.comic'
/** A lock that is free is granted at once. After this long, another tab has it. */
const PATIENCE = 300

/** One tab at a time writes the comic, so two never save over each other. `null` while asking. */
export function useOnlyTab(): { mine: boolean | null; takeOver(): void } {
  const [mine, setMine] = useState<boolean | null>(null)
  const [turn, setTurn] = useState({ steal: false })

  useEffect(() => {
    if (!navigator.locks) return setMine(true)
    let gone = false
    let release = () => {}
    const waiting = new AbortController()
    const late = setTimeout(() => setMine(false), PATIENCE)
    const hold = () => {
      clearTimeout(late)
      if (gone) return
      setMine(true)
      return new Promise<void>((done) => { release = done })
    }
    // Without `steal` this waits in line, so closing the other tab frees this one.
    navigator.locks.request(NAME, turn.steal ? { steal: true } : { signal: waiting.signal }, hold).catch(() => {
      if (!gone) setMine(false)
    })
    return () => {
      gone = true
      clearTimeout(late)
      waiting.abort()
      release()
    }
  }, [turn])

  return { mine, takeOver: () => setTurn({ steal: true }) }
}
