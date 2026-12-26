import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FOOT_ASKS } from '../../shared/lines.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import type { Playing } from '../sound.ts'
import { lessMotion } from '../ui/motion.ts'
import { usePlayer } from '../usePlayer.ts'

type Props = {
  who: keyof typeof FOOT_ASKS
  name: string
  /** The line in English. It stands under the words. */
  means?: string
  /** What stands under that. */
  note?: ReactNode
  /** The colour of the page above, so that the grass grows out of it. */
  ground?: string
  /** What stands beside them. It is told whether they have been tapped. */
  beside?(tapped: boolean): ReactNode
  /** How long that takes after the first tap, before the question comes. */
  wait?: number
  children(playing: Playing | null): ReactNode
}

/** Somebody from the page stands in the grass at its end. A tap, and they ask what every listener asks. */
export function Asks({ who, name, means = 'And then what happened?', note, ground, beside, wait = 0, children }: Props) {
  const { playing, play, stop } = usePlayer()
  const [tapped, setTapped] = useState(false)
  const later = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(later.current), [])
  const { line, lang, face } = FOOT_ASKS[who]
  const id = `foot-${who}`
  if (!hasClip(id)) return null
  const ask = () => {
    clearTimeout(later.current)
    if (playing) return stop()
    const sound = clip(id)
    later.current = setTimeout(() => void play(sound).catch(() => {}), tapped || lessMotion() ? 0 : wait)
    setTapped(true)
  }
  return (
    <div className="foot-meadow" style={{ background: ground } as CSSProperties}>
      <button type="button" className={`foot-who w-${who}${playing ? ` says says-${lang.slice(0, 2)}` : ''}`} onClick={ask}>
        <span className="unseen">{name} says: </span>
        <span className={`foot-asks acts print as-${face}`}><SpokenLine line={line} lang={lang} beats={beatsIn(id)} playing={playing} /><span className="second foot-means">{means}</span>{note}<span className="foot-hear"><Icon name={playing ? 'stop' : 'voice'} /> {playing ? 'Stop' : 'Hear me'}</span></span>
        <span className="foot-figure" aria-hidden="true">{children(playing)}</span>
      </button>
      {beside?.(tapped)}
    </div>
  )
}
