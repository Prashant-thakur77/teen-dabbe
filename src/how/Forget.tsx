import { useState } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { compareWords } from '../../shared/words.ts'
import { beatsIn, clip } from '../clips.ts'
import { Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { LINE, WORDS } from './trip.ts'

/** The king on stage, and the check after it. A tapped word is one he forgets. */
export function Forget() {
  const [lost, setLost] = useState<number[]>([])
  const { playing, play } = usePlayer()
  const check = compareWords(LINE, WORDS.filter((_, i) => !lost.includes(i)).join(' '), 'angry')
  return (
    <div className="desk king-desk">
      <button type="button" className="figure" onClick={() => void play(clip('h1')).catch(() => {})}>
        <Sun />
        <Shout playing={playing} />
        <Performer drawing={DRAWINGS.king} mouth={MOUTHS.king} face="angry" playing={playing} />
        <span className="hear"><Icon name="play" /> Hear him</span>
      </button>
      <div className="acts print as-angry"><SpokenLine line={LINE} lang="hi-IN" beats={beatsIn('h1')} playing={playing} /></div>
      <p><b>Tap a word, and the king forgets it.</b></p>
      <div className="chips words" role="group" aria-label="Words the king says">
        {WORDS.map((w, i) => (
          <button key={w} type="button" lang="hi" className="print" aria-pressed={!lost.includes(i)} onClick={() => setLost((all) => (all.includes(i) ? all.filter((x) => x !== i) : [...all, i]))}>{w}</button>
        ))}
      </div>
      <p className={`verdict ${check.clean ? 'yes' : 'no'}`} role="status">
        {check.clean ? 'Four of four words. This take may be heard.'
          : <>Lost: <b lang="hi">{check.missing.join(' ')}</b>. Nobody hears this take. He says it once more, and the better take is kept. If a word is still off, the box says which one.</>}
      </p>
    </div>
  )
}
