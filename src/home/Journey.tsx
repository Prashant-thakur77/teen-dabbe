import { useState, type ReactNode } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { HOME } from '../../shared/lines.ts'
import { MITHI, MITHI_MOUTH } from '../../shared/mithi.ts'
import { NANA, NANA_MOUTH } from '../../shared/nana.ts'
import { beatsIn, clip } from '../clips.ts'
import { rays } from '../print/ink.ts'
import { LOGO } from '../print/logo.ts'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import { usePoses } from './usePoses.ts'

const KING = HOME[0]!
const SUN = rays(50, 62, 120, 20, 11)

/** The line itself, drawn from her box to his ear. It trembles where somebody speaks. */
const THREAD = 'M4 34C30 30 50 34 74 32c10-1 12-20 22-20s12 40 24 40 12-46 24-46 12 48 24 48 12-38 24-38 12 22 26 20c60-7 150 4 226 0 10-1 12-20 22-20s12 40 24 40 12-48 24-48 12 50 24 50 12-40 24-40 12 24 26 22c70-7 160 5 240 0 10-1 12-18 22-18s12 36 24 36 12-42 24-42 12 44 24 44 12-34 24-34 12 20 26 18C1010 28 1100 38 1197 32'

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

function Box({ n, lid, title, scene, children }: { n: number; lid: 'en' | 'hi' | 'ta'; title: string; scene: ReactNode; children: ReactNode }) {
  return (
    <li className={`step-box b${n}`}>
      <div className="open-box"><div className="tray">{scene}</div><Lid n={lid} /></div>
      <h3>{title}</h3>
      <p>{children}</p>
    </li>
  )
}

/** One line on its way. Each box slides open as the page is scrolled; where that is not possible, all three stand open. */
export function Journey() {
  const hindi = usePlayer()
  const tamil = usePlayer()
  /** The feeling shows only once somebody has asked to hear it, so the guess at the top of the page is not given away. */
  const [heard, setHeard] = useState(false)
  const angry = usePoses()[KING.id]
  const king = heard && angry ? angry : { drawing: DRAWINGS.king, mouth: MOUTHS.king }
  const how = `acts print as-${heard ? KING.face : 'none'}`
  return (
    <section className="journey" aria-labelledby="journey">
      <div className="journey-stay">
        <div className="one-line">
          <h2 id="journey">One line, from her mouth to his ear</h2>
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d={THREAD} /></svg>
        </div>
        <ol>
          <Box n={1} lid="en" title="She says it" scene={
            <div className="scene says">
              <Performer drawing={MITHI} mouth={MITHI_MOUTH} face={null} playing={null} />
              <div className="heard print" lang="hi">
                <span>{KING.line} <Icon name="yes" /></span>
                <span>{KING.line} <Icon name="yes" /></span>
              </div>
            </div>
          }>
            In her own words. It is written down twice, and if the two do not agree, the page asks. It never guesses for her.
          </Box>
          <Box n={2} lid="hi" title="The king says it her way" scene={
            <button type="button" className="scene" onClick={() => { setHeard(true); void hindi.play(clip(KING.id)).catch(() => {}) }}>
              <Performer {...king} face={heard ? KING.face : null} playing={hindi.playing} />
              <span className={how}><SpokenLine line={KING.line} lang="hi-IN" beats={beatsIn(KING.id)} playing={hindi.playing} /></span>
              <span className="hear"><Icon name="play" /> Hear it</span>
            </button>
          }>
            Sarvam's latest TTS model performs the face she picked. Then every word is checked against hers.
          </Box>
          <Box n={3} lid="ta" title="He hears the feeling" scene={
            <button type="button" className="scene" onClick={() => { setHeard(true); void tamil.play(clip('h1-ta')).catch(() => {}) }}>
              <Performer drawing={NANA} mouth={NANA_MOUTH} face={null} playing={null} />
              <span className={how}><SpokenLine line={KING.tamil} lang="ta-IN" beats={beatsIn('h1-ta')} playing={tamil.playing} /></span>
              <span className="hear"><Icon name="play" /> Hear it in Tamil</span>
            </button>
          }>
            In another language, on a private link. He guesses the face before anybody tells him.
          </Box>
        </ol>
      </div>
    </section>
  )
}
