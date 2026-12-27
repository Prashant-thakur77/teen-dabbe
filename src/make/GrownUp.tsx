import { useRef, useState, type ReactNode } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Lang } from '../../shared/types.ts'
import { loadClip, type Loaded } from '../sound.ts'
import { fill, useText } from '../text/index.tsx'
import { Curtain } from '../ui/Curtain.tsx'
import { Icon } from '../ui/icons.tsx'
import { Marked } from '../ui/Marked.tsx'
import { KeepFilm } from '../film/KeepFilm.tsx'
import { Postage } from '../ui/Postage.tsx'
import { drawingOf, hasInk, type About, type Box } from './draft.ts'
import { Differs } from './HearStep.tsx'
import { LinkForm } from './LinkForm.tsx'
import type { Made } from './Ready.tsx'
import { scenesOf } from './scenes.ts'

const HOLD = 1200

type Props = {
  boxes: Box[]
  lang: Lang
  about: About
  play(s: Promise<Loaded>): Promise<boolean>
  onAbout(a: About): void
  onChange(p: Partial<Box>, n: number): void
  onFix(n: number): void
  onMade(m: Made): void
}

/** Opens when a grown-up holds the button. A small finger that only taps stays in the story. */
export function GrownUp({ boxes, lang, about, play, onAbout, onChange, onFix, onMade }: Props) {
  const t = useText()
  const [open, setOpen] = useState(false)
  const [holding, setHolding] = useState(false)
  const [short, setShort] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const release = () => {
    if (holding) setShort(true)
    clearTimeout(timer.current)
    setHolding(false)
  }
  if (!open) {
    const star = boxes.find(hasInk)
    return (
      <div className="gate">
        {star && <Postage whole drawing={drawingOf(star)} mouth={star.mouth} />}
        <h2>{about.back ? t.linkTitle : t.gateTitle}</h2>
        <p>{t.gateText}</p>
        <button
          type="button"
          className={`quiet hold${holding ? ' holding' : ''}`}
          onPointerDown={() => { setHolding(true); timer.current = setTimeout(() => setOpen(true), HOLD) }}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setOpen(true) }}
        >
          <span>{t.hold}</span>
        </button>
        <p className="hint" role="status">{short && !holding && t.holdLonger}</p>
      </div>
    )
  }
  // Every word of every box came back, so the list is folded. Anything else lies open.
  const fine = (b: Box) => b.plays === 'silent' || (b.plays === 'performed' && !!b.take?.check.clean && !b.take.check.near?.length)
  const sure = boxes.every(fine)
  const words = (
      <section aria-labelledby="check">
        <h2 id="check">{t.checkTitle}</h2>
        <details className="all-words" open={!sure}>
          <summary>{sure ? t.allThere : t.yourWords}</summary>
          <ol className="checks">
            {boxes.map((b, i) => ({ b, i })).sort((x, y) => Number(fine(x.b)) - Number(fine(y.b))).map(({ b, i }) => (
              <li key={i}>
                <b>{fill(t.box, { n: i + 1 })}</b>
                <Words box={b} lang={lang} />
                <div className="row">
                  {b.take && b.plays === 'performed' && <button type="button" className="quiet" onClick={() => void play(loadClip(b.take!.clip))}><Icon name="play" /> {t.theVoice}</button>}
                  {b.own && <button type="button" className="quiet" onClick={() => void play(loadClip(b.own!))}><Icon name="play" /> {t.theTape}</button>}
                </div>
                <details>
                  <summary>{t.changeThis}</summary>
                  <div className="row">
                    <button type="button" className="quiet" onClick={() => onFix(i)}>{b.plays === 'silent' ? t.giveWords : t.fix}</button>
                    {b.own && b.plays === 'performed' && <button type="button" className="quiet" onClick={() => onChange({ plays: 'own' }, i)}>{t.useTape}</button>}
                    {b.take && b.plays === 'own' && <button type="button" className="quiet" onClick={() => onChange({ plays: 'performed' }, i)}>{t.useVoice}</button>}
                    {b.plays !== 'silent' && <button type="button" className="quiet" onClick={() => onChange({ plays: 'silent' }, i)}>{t.leaveSilent}</button>}
                  </div>
                </details>
                <Curtain trace={[...(b.asked?.trace ?? []), ...b.trace]} />
              </li>
            ))}
          </ol>
        </details>
      </section>
  )
  return (
    <div className="grown">
      {!sure && words}
      <LinkForm boxes={boxes} lang={lang} about={about} onAbout={onAbout} onMade={onMade} play={play}>
        {sure && words}
        <KeepFilm key={boxes.map((b) => `${b.plays}${b.take?.sig ?? ''}`).join()} scenes={() => scenesOf(boxes)} names={about.names} />
      </LinkForm>
    </div>
  )
}

/** What was meant and what the voice said, side by side. */
function Words({ box, lang }: { box: Box; lang: Lang }): ReactNode {
  const t = useText()
  if (box.plays === 'silent') return <p>{t.silent}</p>
  if (box.plays === 'own' || !box.take) return <p>{t.tapeBox} <span lang={webLang(box.lang ?? lang)}>{box.line}</span></p>
  const { check, lang: said } = box.take
  const near = check.near ?? []
  return (
    <>
      <dl>
        <dt>{t.yourWords}</dt>
        <dd lang={webLang(said)}><Marked line={box.line} words={check.missing} near={near.flatMap(([meant]) => meant)} /></dd>
        <dt>{t.voiceSaid}</dt>
        <dd>{check.heard ? <span lang={webLang(said)}><Marked line={check.heard} words={check.added} near={near.flatMap(([, heard]) => heard)} /></span> : t.voiceNothing}</dd>
      </dl>
      <p className={check.clean ? 'all-there' : 'off'}>{!check.clean ? <Differs check={check} from={`${check.heard} ${box.line}`} lang={said} /> : near.length ? t.nearly : t.allThere}</p>
    </>
  )
}
