import { useState } from 'react'
import type { Round } from '../../shared/play.ts'
import type { Face } from '../../shared/types.ts'
import { giveFile } from '../ui/giveFile.ts'

/** The result as a picture. It is painted here, and only the visitor sends it anywhere. */
export function SaveCard({ rounds, guesses }: { rounds: readonly Round[]; guesses: readonly Face[] }) {
  const [state, setState] = useState<'' | 'busy' | 'failed'>('')
  const make = async () => {
    setState('busy')
    try {
      const { resultCard } = await import('./card.ts')
      await giveFile(await resultCard(rounds, guesses))
      setState('')
    } catch {
      setState('failed')
    }
  }
  return (
    <>
      <button type="button" className="button" disabled={state === 'busy'} onClick={() => void make()}>Keep the card</button>
      {state === 'failed' && <p role="alert">The picture could not be made in this browser.</p>}
    </>
  )
}
