import type { ReactNode } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { HOME } from '../../shared/lines.ts'
import { MITHI, MITHI_MOUTH } from '../../shared/mithi.ts'
import { NANA, NANA_MOUTH } from '../../shared/nana.ts'
import type { Posed } from '../../shared/poses.ts'
import type { Face } from '../../shared/types.ts'
import { beatsIn, clip } from '../clips.ts'
import { rays } from '../print/ink.ts'
import { LOGO } from '../print/logo.ts'
import type { Playing } from '../sound.ts'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { HERS, HIS, PLACES, SHEET, STANDS, STRIP, type Place } from './thread.ts'
import { usePoses } from './usePoses.ts'
import { Road } from './Road.tsx'

const KING = HOME[0]!
const SUN = rays(50, 62, 120, 20, 11)

/** The line, dark at its edges so that it can be seen on every colour. On a wide screen it runs over all three boxes; on a phone each box shows its own part. */
function Thread({ of = { x: 0, y: 0, ...SHEET }, className }: { of?: Place; className: string }) {
  return (
    <svg className={className} viewBox={`${of.x} ${of.y} ${of.w} ${of.h}`} aria-hidden="true">
      {[HERS, HIS].map((d, i) => <g key={d} className={i ? 'his-part' : 'her-part'}><path className="edge" pathLength="1" d={d} /><path pathLength="1" d={d} /></g>)}
    </svg>
  )
}

/** The lid of one box: a numeral of the logo, as large as the box. */
function Lid({ n }: { n: 'en' | 'hi' | 'ta' }) {
  const { w, d } = LOGO[`three.${n}`]
  const s = Math.min(0.3, 62 / w)
  return (
    <svg className="lid" viewBox="0 0 100 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="100" height="124" />
      <path className="lid-sun" d={SUN} />
      <path className="lid-num" transform={`translate(${50 - (w * s) / 2} ${62 - 100 * s}) scale(${s})`} d={d} />
    </svg>
  )
}

type BoxProps = { n: 1 | 2 | 3; lid: 'en' | 'hi' | 'ta'; title: string; who: Posed; face?: Face; line: ReactNode; strip: ReactNode; playing?: Playing | null; onPlay?: () => void; children: ReactNode }

/** One box: the words above, the figure under them, and a strip below its feet for whatever can be pressed. */
function Box({ n, lid, title, who, face, line, strip, playing = null, onPlay, children }: BoxProps) {
  const place = PLACES[n - 1]!
  const { size, feet } = STANDS[n - 1]!
  const Scene = onPlay ? 'button' : 'div'
  return (
    <li className={`step-box b${n}`} style={{ '--w': place.w, '--h': place.h, '--size': size, '--top': place.h - 12 - STRIP - feet * size } as React.CSSProperties}>
      <div className="open-box">
        <Scene {...(onPlay ? { type: 'button', onClick: onPlay } : {})} className="scene">
          <span className="stands"><Performer printed drawing={who.drawing} mouth={who.mouth} face={face ?? null} playing={playing} /></span>
          <Thread of={{ ...place, x: place.x + 6, y: place.y + 6, w: place.w - 12, h: place.h - 12 }} className="thread own" />
          <span className="rides acts print">{line}</span>
          <span className="press">{strip}</span>
        </Scene>
        <Lid n={lid} />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
    </li>
  )
}

/** One line on its way. Each box slides open as the page is scrolled; where that is not possible, all three stand open. */
export function Journey() {
  const hindi = usePlayer()
  const tamil = usePlayer()
  const king = usePoses()[KING.id] ?? { drawing: DRAWINGS.king, mouth: MOUTHS.king }
  return (
    <section className="journey" aria-labelledby="journey">
      <div className="journey-stay">
        <h2 id="journey">One line, from her mouth to his ear</h2>
        <div className="sheet3">
          <ol>
            <Box n={1} lid="en" title="She says it" who={{ drawing: MITHI, mouth: MITHI_MOUTH }} line={<SpokenLine line={KING.line} lang="hi-IN" playing={null} />} strip={<>Two ears agree <Icon name="yes" /><Icon name="yes" /></>}>
              Her own words are written down twice, and if the two do not agree, the page asks her.
            </Box>
            <Box n={2} lid="hi" title="The king says it her way" who={king} face={KING.face} playing={hindi.playing} onPlay={() => void hindi.play(clip(KING.id)).catch(() => {})} line={<SpokenLine line={KING.line} lang="hi-IN" beats={beatsIn(KING.id)} playing={hindi.playing} />} strip={<span className="hear"><Icon name="play" /> Hear it</span>}>
              Sarvam's latest TTS model performs the face she picked, and every word is checked against hers.
            </Box>
            <Box n={3} lid="ta" title="He hears the feeling" who={{ drawing: NANA, mouth: NANA_MOUTH }} onPlay={() => void tamil.play(clip('h1-ta')).catch(() => {})} line={<SpokenLine line={KING.tamil} lang="ta-IN" beats={beatsIn('h1-ta')} playing={tamil.playing} />} strip={<span className="hear"><Icon name="play" /> Hear it in Tamil</span>}>
              In another language, on a private link, he guesses the face before anybody tells him.
            </Box>
          </ol>
          <Thread className="thread all" />
          <Road />
        </div>
      </div>
    </section>
  )
}
