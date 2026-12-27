import { useEffect, useRef, useState } from 'react'
import { bothNames, linkTag } from '../../shared/names.ts'
import type { Lang, Trace } from '../../shared/types.ts'
import { Envelope } from '../comic/Envelope.tsx'
import { KeepFilm } from '../film/KeepFilm.tsx'
import type { Mine } from '../keep.ts'
import { dayIn, fill, textIn, useLang, useText } from '../text/index.tsx'
import { Curtain } from '../ui/Curtain.tsx'
import { Icon } from '../ui/icons.tsx'
import { Qr } from '../ui/Qr.tsx'
import { Across, type Crossed } from './Across.tsx'
import { drawingOf, type Box } from './draft.ts'
import { CURTAIN } from './HearStep.tsx'
import { SayMore, SayMoreButton, useSayMore } from './SayMore.tsx'
import { scenesOf } from './scenes.ts'
import './letter.css'
import './ready.css'

export type Made = { comic: Mine; theirs: Lang; trace: Trace[]; crossed: Crossed[] }
type Props = Made & { boxes: Box[]; onChange(): void; onAgain(): void }

/** Her three boxes fold into a letter. First comes the one button that sends it, and all the rest stands below the line. */
export function Ready({ comic, theirs, trace, crossed, boxes, onChange, onAgain }: Props) {
  const t = useText()
  const page = useLang()
  const tag = linkTag(theirs, comic.names)
  const url = `${location.origin}/c/${comic.id}${tag}`
  const [copied, setCopied] = useState(false)
  /** It is on its way. The letter leaves the page and comes back for another look. */
  const [sent, setSent] = useState(false)
  const [hello, setHello] = useState('')
  // The message is in the reader's language, so the link explains itself before it is opened.
  useEffect(() => void textIn(theirs).then((text) => setHello(text.hello)), [theirs])
  // The form before this was long. The letter must not be off the screen, and a reader who listens starts at its heading.
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    scrollTo(0, 0)
  }, [])
  const more = useSayMore(theirs)
  /** A link alone is easy to paste anywhere. With words of the parent, they go along, or they would be lost. */
  const message = [comic.names ? bothNames(comic.names) : '', more.text.trim(), hello, url].filter(Boolean).join('\n')
  return (
    <section aria-labelledby="ready" className={sent ? 'ready leaves' : 'ready'} onAnimationEnd={(e) => e.animationName === 'posted' && setSent(false)}>
      <Envelope boxes={boxes.map((b, i) => ({ n: i + 1, drawing: drawingOf(b), mouth: b.mouth }))} names={comic.names} move="closing" />
      <div className="ready-send">
        <h1 id="ready" ref={title} tabIndex={-1}>{t.linkReady}</h1>
        {comic.names && <p className="unseen">{bothNames(comic.names)}</p>}
        <div className="ready-lines">
          <h2>{t.theyHear}</h2>
          <Across rows={crossed} theirs={theirs} />
        </div>
        <SayMore more={more} />
        <a className="button" target="_blank" rel="noreferrer" onClick={() => setSent(true)} href={`https://wa.me/?text=${encodeURIComponent(message)}`}>{t.whatsapp} <Icon name="next" /></a>
        <SayMoreButton more={more} />
        <div className="ready-two">
        <button type="button" className="quiet" aria-live="polite" onClick={() => void navigator.clipboard.writeText(more.text.trim() ? message : url).then(() => setCopied(true), () => setCopied(false))}>{copied ? t.copied : t.copy}</button>
        <a className="quiet" href={`/c/${comic.id}`}>{t.waitHere}</a>
        </div>
        <p>{fill(t.sendOne, { date: dayIn(page, comic.expires) })}</p>
      </div>
      <details className="fold-more">
        <summary>{t.more}</summary>
        <div className="ready-link">
          <Qr url={url} label={t.qr} />
          <div>
            <label className="field"><span>{t.privateLink}</span><input readOnly value={url} onFocus={(e) => e.target.select()} /></label>
            <p className="hint">{t.onlyHere}</p>
          </div>
        </div>
        <div className="ready-ways">
          <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${comic.id}?look=1${tag}`}>{t.openTheirs}</a>
          <KeepFilm scenes={() => scenesOf(boxes)} names={comic.names} />
          <button type="button" className="quiet" onClick={onChange}>{t.changeBox}</button>
          <button type="button" className="quiet" onClick={onAgain}>{t.startNew}</button>
        </div>
      </details>
      {CURTAIN && <Curtain trace={trace} />}
    </section>
  )
}
