import { useCallback, useEffect, useRef, useState } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { NEUTRAL } from '../../shared/lines.ts'
import { KINGS } from '../../shared/poses.ts'
import { heightAt, lengthOf, roadOf, type Road } from '../../shared/road.ts'
import { FACES, type Face } from '../../shared/types.ts'
import { written } from '../../shared/words.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import type { Playing } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { en } from '../text/en.ts'
import { HINDI } from '../ui/faces.tsx'
import { lessMotion } from '../ui/motion.ts'
import { wordAt } from '../ui/SpokenLine.tsx'
import { useSeen } from '../ui/useSeen.ts'
import { usePlayer } from '../usePlayer.ts'

type Way = Face | 'plain'
const LINE = NEUTRAL[0]!
const WORDS = written(LINE.line)
const WAYS = ([...FACES, 'plain'] as Way[]).filter((w) => hasClip(`n1-${w}`))
const STILL = { drawing: DRAWINGS.king, mouth: MOUTHS.king }

/** The top of a road as a line through its hills, 1000 wide and 100 high. */
function ridge(road: Road): string {
  const n = Math.min(70, road.hills.length * 2)
  const at = (i: number) => [Math.round((i / n) * 1000), Math.round(1000 - heightAt(road, road.from + (lengthOf(road) * i) / n) * 1000) / 10] as const
  let d = 'M0 100'
  for (let i = 0; i < n; i++) {
    const [[x, y], [x2, y2]] = [at(i), at(i + 1)]
    d += `Q${x} ${y} ${(x + x2) / 2} ${((y + y2) / 2).toFixed(1)}`
  }
  return `${d}L1000 100`
}

/** The same three words, each time as the road that the loudness of the voice makes. He walks along it while he speaks. */
export function Roads() {
  const [land, seen] = useSeen<HTMLDivElement>(0.12)
  const [roads, setRoads] = useState<Partial<Record<Way, Road>>>({})
  const [on, setOn] = useState<Way | null>(null)
  const { playing, play } = usePlayer()
  useEffect(() => {
    if (!seen) return
    let gone = false
    void Promise.all(WAYS.map(async (w) => {
      const { buffer } = await clip(`n1-${w}`)
      return [w, roadOf(buffer.getChannelData(0), buffer.sampleRate)] as const
    })).then((all) => { if (!gone) setRoads(Object.fromEntries(all.filter(([, r]) => r))) }, () => {})
    return () => { gone = true }
  }, [seen])
  const go = useCallback((w: Way) => {
    setOn(w)
    play(clip(`n1-${w}`)).catch(() => {})
  }, [play])
  if (WAYS.length < 2) return null
  const longest = Math.max(0.1, ...Object.values(roads).map(lengthOf))
  return (
    <section className="roads" aria-labelledby="roads">
      <div className="roads-top">
        <h2 id="roads">Each feeling is another road</h2>
        <p className="lead">The hill is as high as he is loud, and as long as he takes. This page draws it from the sound itself. Tap a king, and he walks it.</p>
      </div>
      <div ref={land} className="lands" role="group" aria-label="Hear it and see its road">
        {WAYS.map((w) => <Land key={w} way={w} road={roads[w]} longest={longest} on={on === w} playing={on === w ? playing : null} go={go} />)}
      </div>
    </section>
  )
}

type LandProps = { way: Way; road: Road | undefined; longest: number; on: boolean; playing: Playing | null; go(way: Way): void }

function Land({ way, road, longest, on, playing, go }: LandProps) {
  const walker = useRef<HTMLSpanElement>(null)
  const [word, setWord] = useState(-1)
  const beats = beatsIn(`n1-${way}`)
  const face = way === 'plain' ? null : way

  useEffect(() => {
    const el = walker.current
    if (!el || !on) return
    const put = (far: number, high: number) => {
      el.dataset.out = ''
      el.style.setProperty('--far', String(far))
      el.style.setProperty('--high', high.toFixed(3))
    }
    if (!playing || !road) return
    const calm = lessMotion()
    let frame = 0
    const step = () => {
      if (playing.over()) return
      const t = playing.seconds()
      setWord(beats ? wordAt(beats, t) : -1)
      if (!calm) put(Math.max(0, Math.min(1, (t - road.from) / lengthOf(road))), heightAt(road, t))
      frame = requestAnimationFrame(step)
    }
    step()
    return () => {
      cancelAnimationFrame(frame)
      setWord(-1)
      // He stays where his voice ended, on flat ground.
      if (!calm) put(1, 0)
    }
  }, [on, playing, road, beats])

  // Somebody else speaks now, so he goes home.
  useEffect(() => {
    if (!on) delete walker.current?.dataset.out
  }, [on])

  const top = road && ridge(road)
  return (
    <button type="button" className={`land${playing ? ' walking' : ''}${road ? ' drawn' : ''}`} {...(face ? { 'data-face': face } : {})} aria-pressed={on} onClick={() => go(way)} style={{ '--share': road ? lengthOf(road) / longest : 0.5 } as React.CSSProperties}>
      <span className="land-name"><b>{face ? en.faces[face] : 'Plain voice'}</b>{face && <> <b lang="hi" className="print">{HINDI[face]}</b></>}</span>
      <span className="ground" aria-hidden="true" />
      {top && <svg className="hill" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path className="earth" d={`${top}V104H0Z`} /><path className="ridge" d={top} /></svg>}
      <span className="land-words print" lang="hi" style={{ gridTemplateColumns: WORDS.map((_, i) => `minmax(min-content, ${beats?.[i] ? beats[i][1] - beats[i][0] : 1}fr)`).join(' ') }}>
        {WORDS.flatMap((t, i) => [i > 0 && ' ', <span key={i}><span className={i === word ? 'now' : ''}>{t}</span></span>])}
      </span>
      {road && <span className="stone"><b>{road.seconds.toFixed(1)}</b> <span>sec</span></span>}
      <span ref={walker} className="walker" aria-hidden="true"><Performer printed {...(face ? KINGS[face] : STILL)} face={face} playing={playing} /></span>
    </button>
  )
}
