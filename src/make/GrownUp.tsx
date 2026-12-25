import { useRef, useState, type ReactNode } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Lang } from '../../shared/types.ts'
import { toWords } from '../../shared/words.ts'
import { loadClip, type Loaded } from '../sound.ts'
import { fill, useText } from '../text/index.tsx'
import { Curtain } from '../ui/Curtain.tsx'
import { Icon } from '../ui/icons.tsx'
import type { Scene } from '../film/film.ts'
import { KeepFilm } from '../film/KeepFilm.tsx'
import { drawingOf, type About, type Box } from './draft.ts'
import { differs } from './HearStep.tsx'
import { LinkForm } from './LinkForm.tsx'

const HOLD = 1200

type Props = {
  boxes: Box[]
  lang: Lang
  about: About
  play(s: Promise<Loaded>): Promise<boolean>
  onAbout(a: About): void
  onChange(p: Partial<Box>, n: number): void
  onFix(n: number): void
}

/** Opens when a grown-up holds the button. A small finger that only taps stays in the story. */
export function GrownUp({ boxes, lang, about, play, onAbout, onChange, onFix }: Props) {
  const t = useText()
  const [open, setOpen] = useState(false)
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const release = () => {
    clearTimeout(timer.current)
    setHolding(false)
  }
  if (!open) {
    return (
      <div className="gate">
        <h2>{about.back ? t.linkTitle : t.gateTitle}</h2>
        <p>{t.gateText}</p>
        <button
          type="button"
          className={`button hold${holding ? ' holding' : ''}`}
          onPointerDown={() => { setHolding(true); timer.current = setTimeout(() => setOpen(true), HOLD) }}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setOpen(true) }}
        >
          <span>{t.hold}</span>
        </button>
      </div>
    )
  }
  return (
    <div className="grown">
      <section aria-labelledby="check">
        <h2 id="check">{t.checkTitle}</h2>
        <ol className="checks">
          {boxes.map((b, i) => (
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
      </section>
      <LinkForm boxes={boxes} lang={lang} about={about} onAbout={onAbout} />
      <section>
        <KeepFilm key={boxes.map((b) => `${b.plays}${b.take?.sig ?? ''}`).join()} scenes={() => scenesOf(boxes)} names={about.names} />
      </section>
    </div>
  )
}

const scenesOf = (boxes: Box[]): Promise<Scene[]> =>
  Promise.all(boxes.map(async (b) => {
    const performed = b.plays === 'performed' && b.take
    const clip = performed ? performed.clip : b.plays === 'own' ? b.own : null
    return {
      drawing: drawingOf(b), mouth: b.mouth, face: performed ? performed.face : null,
      line: performed ? performed.line : clip ? b.line : undefined, beats: performed ? performed.beats : undefined, clip: clip && (await loadClip(clip)),
    }
  }))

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
      <p className={check.clean ? 'all-there' : 'off'}>{!check.clean ? differs(box.take, t) : near.length ? t.nearly : t.allThere}</p>
    </>
  )
}

/** A wave under a word that was lost or added, dots under one that only came out a little differently. */
function Marked({ line, words, near }: { line: string; words: string[]; near: string[] }) {
  const lost = [...words]
  const close = [...near]
  const taken = (from: string[], word: string) => {
    const at = from.indexOf(word)
    if (at >= 0) from.splice(at, 1)
    return at >= 0
  }
  return line.split(/(\s+)/).map((part, i) => {
    const word = toWords(part)[0] ?? ''
    if (taken(lost, word)) return <mark key={i}>{part}</mark>
    return taken(close, word) ? <mark key={i} className="near">{part}</mark> : part
  })
}
