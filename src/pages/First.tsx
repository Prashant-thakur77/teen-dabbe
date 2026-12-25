import { STROKES } from '../../shared/drawings.ts'
import { CRAYONS } from '../stage/colours.ts'
import { Brand } from '../ui/Foot.tsx'

export const HERO = 'Mithi is five and cannot write yet. Her drawing tells her story out loud.'
export const FIRST_ASK = 'She drew three boxes, said what happens in each, and picked a feeling. Tap the king and listen. Is he angry, sad, laughing or whispering?'

/** The top of the home page as plain HTML. It stands in the file itself, so a slow phone shows the king before the script is there. */
export function First() {
  return (
    <div className="page">
      <header className="top"><Brand /></header>
      <main>
        <section className="show">
          <div className="show-head"><h1>{HERO}</h1></div>
          <div className="show-paper">
            <div className="paper">
              <svg id="first" className="under first" viewBox="0 0 1000 1000" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {STROKES.king.map((s, i) => <path key={i} stroke={CRAYONS[s.c]} strokeWidth={s.w} d={`M${s.p.join(' ')}`} />)}
              </svg>
            </div>
          </div>
          <div className="show-panel"><p className="big">{FIRST_ASK}</p></div>
        </section>
      </main>
    </div>
  )
}
