import { useState } from 'react'
import type { Face } from '../../shared/types.ts'
import { BOARD, STANDS } from '../../shared/voices.ts'
import { beatsIn, clip } from '../clips.ts'
import { Performer } from '../stage/Performer.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

const HOMEWARD = BOARD.find((b) => b.voice === 'daadi')!

/** The voices end with Nani, who wants to go home. How she says it is up to the visitor. */
export function NaniGoes() {
  const { playing, play } = usePlayer()
  const [face, setFace] = useState<Face | null>(null)
  const say = (f: Face) => {
    setFace(f)
    play(clip(`${HOMEWARD.id}-${f}`)).catch(() => {})
  }
  return (
    <div className="foot-meadow" style={{ background: 'var(--teal)' }}>
      <div className="foot-who w-nani plays">
        <div className={`foot-asks acts print as-${face ?? 'none'}`} aria-live="polite">
          <SpokenLine line={HOMEWARD.line} lang="hi-IN" beats={face ? beatsIn(`${HOMEWARD.id}-${face}`) : undefined} playing={playing} />
          <p className="second">{HOMEWARD.english} How does Nani say it?</p>
          <FacePicker keys={false} label="How Nani says it" chosen={face} onPick={say} />
        </div>
        <span className="foot-figure" aria-hidden="true"><Performer printed drawing={STANDS.daadi.drawing} mouth={STANDS.daadi.mouth} face={face} playing={playing} /></span>
      </div>
    </div>
  )
}
