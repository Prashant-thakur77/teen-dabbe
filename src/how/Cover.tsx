import { KINGS } from '../../shared/poses.ts'
import { HOME } from '../../shared/lines.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Rays } from '../print/Label.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { useWord } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { LINE, WORDS } from './trip.ts'

const FACE = HOME[0]!.face

/** The four words as large as the page, and the king who says them looks in from below. */
export function Cover() {
  const { playing, play, stop } = usePlayer()
  const now = useWord(playing, beatsIn('h1'))
  return (
    <section className="how-open">
      <h1>Follow four words</h1>
      <p lang="hi" className="print how-line">{WORDS.map((w, i) => <span key={w} className={i === now ? 'said-now' : undefined} style={{ '--i': i } as React.CSSProperties}>{w}{i === WORDS.length - 1 ? LINE.slice(LINE.lastIndexOf(w) + w.length) : ' '}</span>)}</p>
      <p className="lead slip">Where has my mango gone? Mithi says it. Her grandfather hears it in Tamil. Four checks can stop it on the way.</p>
      {hasClip('h1') && (
        <button type="button" className="button big how-hear" onClick={() => (playing ? stop() : void play(clip('h1')).catch(() => {}))}><Icon name={playing ? 'stop' : 'play'} /> {playing ? 'Stop' : 'Hear the four words'}</button>
      )}
      <span className="how-halo" aria-hidden="true"><Rays /></span>
      <div className="how-king" aria-hidden="true"><Performer printed {...KINGS[FACE]} face={FACE} playing={playing} /></div>
    </section>
  )
}
