import { useEffect, useMemo, useRef, useState } from 'react'
import { likelyMouth } from '../../shared/acting.ts'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { AND_THEN, andThenClip } from '../../shared/lines.ts'
import type { Face, Stroke } from '../../shared/types.ts'
import { beatsIn, clip } from '../clips.ts'
import { beginWith } from '../make/draft.ts'
import { Board } from '../stage/Board.tsx'
import { Felt } from '../stage/Felt.tsx'
import { Sticks } from '../stage/Sticks.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { useSeen } from '../ui/useSeen.ts'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'

/** Somebody looks out of the empty box, blinks, and leaves two eyes and a mouth to draw round. */
function Peek() {
  const [ref, seen] = useSeen<SVGSVGElement>(0.6)
  return (
    <svg ref={ref} className={`peek${seen ? ' seen' : ''}`} viewBox="0 0 1000 1000" aria-hidden="true">
      {/* Wax on rough paper: the same grain as every other drawing here. */}
      <filter id="wax" x="-.2" y="-.3" width="1.4" height="1.6">
        <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="grain" />
        <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 5.8" result="holes" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="22" result="rough" />
        <feComposite in="rough" in2="holes" operator="in" />
      </filter>
      <g filter="url(#wax)">
      <path pathLength={1} className="eye" d="M352 392q-6 26 2 54" />
      <path pathLength={1} className="eye" d="M618 386q8 28 0 56" />
      <path pathLength={1} d="M330 610q74 96 176 92 104-6 166-104" />
      </g>
    </svg>
  )
}

/** An empty box at the end of every public page. Whatever is drawn in it can talk, and it is box one when /make opens. */
export function Scribble() {
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [colour, setColour] = useState(1)
  const [kept, setKept] = useState(true)
  /** The face it talked with last. Null while somebody draws. */
  const [face, setFace] = useState<Face | null>(null)
  const { playing, play, stop } = usePlayer()
  /** A finger draws only after a tap, so scrolling past leaves no mark. Out of sight, the box waits for a tap again. */
  const [awake, setAwake] = useState(false)
  const paper = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sight = new IntersectionObserver(([e]) => !e?.isIntersecting && setAwake(false))
    sight.observe(paper.current!)
    return () => sight.disconnect()
  }, [])
  /** Nobody drawn yet? Then the cat steps in. */
  const mine = strokes.length > 0
  const drawing = useMemo(() => (mine ? { strokes } : DRAWINGS.cat), [mine, strokes])
  const mouth = useMemo(() => (mine ? likelyMouth(strokes) : MOUTHS.cat), [mine, strokes])
  const talk = (f: Face) => {
    setFace(f)
    play(clip(andThenClip(f))).catch(() => {})
  }
  const draw = () => {
    stop()
    setFace(null)
  }
  const wake = () => {
    draw()
    setAwake(true)
  }
  const go = () => {
    if (beginWith(strokes)) location.href = '/make'
    else setKept(false)
  }
  return (
    <div className="scribble">
      <div ref={paper} className={`paper${face ? ' talks' : ''}`} data-face={face ?? undefined} onPointerDownCapture={(e) => (awake || e.pointerType !== 'touch') && draw()}>
        <Board strokes={strokes} colour={colour} width={26} onStroke={(s) => setStrokes((all) => [...all, s])} label="An empty box. Draw in it." asleep={!awake} onWake={wake} />
        {face && <Felt drawing={drawing} mouth={mouth} face={face} playing={playing} atOnce />}
        {!mine && !face && <><Peek /><span className={`scribble-hint${awake ? '' : ' by-hand'}`}>Draw here</span></>}
        {!awake && !face && <span className="scribble-hint by-finger">Tap to draw</span>}
        {face && <div className={`scribble-says acts print as-${face}`}><SpokenLine line={AND_THEN.line} lang="hi-IN" beats={beatsIn(andThenClip(face))} playing={playing} /></div>}
        {mine && <button type="button" className="tool" aria-label="Take back the last line" onClick={() => { draw(); setStrokes((all) => all.slice(0, -1)) }}><Icon name="undo" /></button>}
      </div>
      <div className="crayons">
        <Sticks colour={colour} onPick={setColour} />
      </div>
      <p className="scribble-ask" role="status">{face ? <>It asks: {AND_THEN.english}</> : 'Pick a face, and the drawing talks.'}</p>
      <FacePicker label="How the drawing talks" chosen={face} onPick={talk} keys={false} />
      {mine
        ? <button type="button" className="button big" onClick={go}>This is box one <Icon name="next" /></button>
        : <a className="button big" href="/make">Make yours <Icon name="next" /></a>}
      {!kept && <p className="hint" role="status">You already have a comic on the go. <a href="/make">Go on with that one</a></p>}
    </div>
  )
}
