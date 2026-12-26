import type { CSSProperties, ReactNode } from 'react'
import { AND_THEN, FOOT_ASKS } from '../../shared/lines.ts'
import { beatsIn, clip, hasClip } from '../clips.ts'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import type { Playing } from '../sound.ts'
import { usePlayer } from '../usePlayer.ts'

/** The ear asks in the voice the last box of the first page already has. */
const EAR = { face: 'whisper', lang: 'hi-IN', line: AND_THEN.line } as const

type Props = {
  who: keyof typeof FOOT_ASKS | 'ear'
  name: string
  /** The colour of the page above, so that the grass grows out of it. */
  ground?: string
  children(playing: Playing | null): ReactNode
}

/** Somebody from the page stands in the grass at its end. A tap, and they ask what every listener asks. */
export function Asks({ who, name, ground, children }: Props) {
  const { playing, play, stop } = usePlayer()
  const { line, lang, face } = who === 'ear' ? EAR : FOOT_ASKS[who]
  const id = who === 'ear' ? 'then-whisper' : `foot-${who}`
  if (!hasClip(id)) return null
  return (
    <div className="foot-meadow" style={{ background: ground } as CSSProperties}>
      <button type="button" className={`foot-who w-${who}${playing ? ` says says-${lang.slice(0, 2)}` : ''}`} onClick={() => (playing ? stop() : void play(clip(id)).catch(() => {}))}>
        <span className="unseen">{name} asks: And then? </span>
        <span className={`foot-asks acts print as-${face}`}><SpokenLine line={line} lang={lang} beats={beatsIn(id)} playing={playing} /><span className="foot-hear"><Icon name={playing ? 'stop' : 'voice'} /> {playing ? 'Stop' : 'Hear me'}</span></span>
        <span className="foot-figure" aria-hidden="true">{children(playing)}</span>
      </button>
    </div>
  )
}
