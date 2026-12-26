import { useState } from 'react'
import { KINGS } from '../../shared/poses.ts'
import { compareWords } from '../../shared/words.ts'
import { beatsIn, clip } from '../clips.ts'
import { Sun } from '../print/Label.tsx'
import { Shout } from '../print/Shout.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { useWord } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { LINE, WORDS } from './trip.ts'

/** The king as large as the page, his line behind him, and the check after it. A tapped word is one he forgets. */
export function Forget() {
  const [lost, setLost] = useState<number[]>([])
  const { playing, play } = usePlayer()
  const now = useWord(playing, beatsIn('h1'))
  const check = compareWords(LINE, WORDS.filter((_, i) => !lost.includes(i)).join(' '), 'angry')
  return (
    <div className="shouts">
      <div className="shouts-sun"><Sun /><Shout playing={playing} /></div>
      <div className="shouts-line print" role="group" aria-label="Words the king says">
        {WORDS.flatMap((w, i) => [' ',
          <button key={w} type="button" lang="hi" className={i === now ? 'said-now' : undefined} aria-pressed={!lost.includes(i)} onClick={() => setLost((all) => (all.includes(i) ? all.filter((x) => x !== i) : [...all, i]))}><span>{w}{i === WORDS.length - 1 && '?'}</span></button>,
        ])}
      </div>
      <button type="button" className="shouts-king" onClick={() => void play(clip('h1')).catch(() => {})}>
        <span><Performer {...KINGS.angry} face="angry" playing={playing} /></span>
        <span className="hear"><Icon name="play" /> Hear him</span>
      </button>
      <div className="shouts-check">
        <p className="lead">Tap a word, and the king forgets it.</p>
        <p className={`verdict ${check.clean ? 'yes' : 'no'}`} role="status">
          {check.clean ? 'Four of four words. This take may be heard.'
            : <>Lost: <b lang="hi">{check.missing.join(' ')}</b>. Nobody hears this take. He says it once more, and the better take is kept. If a word is still off, the box says which one.</>}
        </p>
      </div>
    </div>
  )
}
