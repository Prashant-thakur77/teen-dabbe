import { useState } from 'react'
import type { Stroke } from '../../shared/types.ts'
import { beginWith } from '../make/draft.ts'
import { Board } from '../stage/Board.tsx'
import { CRAYONS } from '../stage/colours.ts'
import { Icon } from '../ui/icons.tsx'

/** An empty box at the end of every public page. What is drawn here is box one when /make opens. */
export function Scribble() {
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [colour, setColour] = useState(1)
  const [kept, setKept] = useState(true)
  const go = () => {
    if (beginWith(strokes)) location.href = '/make'
    else setKept(false)
  }
  return (
    <div className="scribble">
      <div className="paper">
        <Board strokes={strokes} colour={colour} width={26} onStroke={(s) => setStrokes((all) => [...all, s])} label="An empty box. Draw in it." />
        {strokes.length === 0 && <span className="scribble-hint">Draw here</span>}
      </div>
      <div className="scribble-row">
        <div className="scribble-crayons" role="group" aria-label="Crayons">
          {CRAYONS.map((c, i) => <button key={c} type="button" className="crayon" style={{ background: c }} aria-pressed={colour === i} aria-label={`Crayon ${i + 1}`} onClick={() => setColour(i)} />)}
        </div>
        {strokes.length > 0 && <button type="button" className="tool" aria-label="Take back the last line" onClick={() => setStrokes((all) => all.slice(0, -1))}><Icon name="undo" /></button>}
      </div>
      {strokes.length > 0
        ? <button type="button" className="button big" onClick={go}>This is box one <Icon name="next" /></button>
        : <a className="button big" href="/make">Make yours <Icon name="next" /></a>}
      {!kept && <p className="hint" role="status">You already have a comic on the go. <a href="/make">Go on with that one</a></p>}
    </div>
  )
}
