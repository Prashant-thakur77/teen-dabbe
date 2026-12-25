import { useEffect, useRef, useState } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { LANGS, type Carried, type Lang, type StoredBox } from '../../shared/types.ts'
import { toWords } from '../../shared/words.ts'
import { api, ApiFail } from '../api.ts'
import { keepComic, myComics, setSharesCounts, sharesCounts, type Mine } from '../keep.ts'
import { loadClip, type Loaded } from '../sound.ts'
import { en } from '../text/en.ts'
import { textIn } from '../text/index.tsx'
import { Icon } from '../ui/icons.tsx'
import { Qr } from '../ui/Qr.tsx'
import { drawingOf, type Box } from './draft.ts'
import { differs } from './HearStep.tsx'

const HOLD = 1200

type Props = { boxes: Box[]; lang: Lang; play(s: Promise<Loaded>): Promise<boolean>; onChange(p: Partial<Box>, n: number): void; onFix(n: number): void }

/** Opens when a grown-up holds the button. A small finger that only taps stays in the story. */
export function GrownUp({ boxes, lang, play, onChange, onFix }: Props) {
  const [open, setOpen] = useState(false)
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const release = () => {
    clearTimeout(timer.current)
    setHolding(false)
  }
  if (!open) {
    return (
      <div className="gate" lang="en">
        <h2>Send it to her grandfather</h2>
        <p>He opens a private link in his own language, guesses her three faces, and draws box four.</p>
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
          For the grown-up: hold this
        </button>
      </div>
    )
  }
  return (
    <div className="grown" lang="en">
      <WordCheck boxes={boxes} lang={lang} play={play} onChange={onChange} onFix={onFix} />
      <LinkForm boxes={boxes} lang={lang} />
    </div>
  )
}

function WordCheck({ boxes, lang, play, onChange, onFix }: Props) {
  return (
    <section aria-labelledby="check">
      <h2 id="check">Is every word right?</h2>
      <ol className="checks">
        {boxes.map((b, i) => (
          <li key={i}>
            <b>Box {i + 1}</b>
            {b.plays === 'silent' ? (
              <p>Silent. Nobody talks here.</p>
            ) : b.plays === 'own' || !b.take ? (
              <p>Plays the recording: <span lang={webLang(b.lang ?? lang)}>{b.line}</span></p>
            ) : (
              <dl>
                <dt>{b.spoken ? 'She said' : b.image ? 'On the paper' : 'Typed'}</dt>
                <dd lang={webLang(b.take.lang)}><Marked line={b.line} words={b.take.check.missing} /></dd>
                <dt>The voice said</dt>
                <dd lang={webLang(b.take.lang)}><Marked line={b.take.check.heard || '(nothing we could hear)'} words={b.take.check.added} /></dd>
                <dt>Checked by listening</dt>
                <dd>{b.take.check.clean ? 'Every word is there. None added.' : differs(b.take, en)}</dd>
              </dl>
            )}
            <div className="row">
              {b.take && b.plays === 'performed' && <button type="button" className="quiet" onClick={() => void play(loadClip(b.take!.clip))}><Icon name="play" /> The voice</button>}
              {b.own && <button type="button" className="quiet" onClick={() => void play(loadClip(b.own!))}><Icon name="play" /> The recording</button>}
            </div>
            <details>
              <summary>Change this box</summary>
              <div className="row">
                <button type="button" className="quiet" onClick={() => onFix(i)}>{b.plays === 'silent' ? 'Give it words' : 'Fix the words'}</button>
                {b.own && b.plays === 'performed' && <button type="button" className="quiet" onClick={() => onChange({ plays: 'own' }, i)}>Play the recording instead</button>}
                {b.take && b.plays === 'own' && <button type="button" className="quiet" onClick={() => onChange({ plays: 'performed' }, i)}>Play the voice instead</button>}
                {b.plays !== 'silent' && <button type="button" className="quiet" onClick={() => onChange({ plays: 'silent' }, i)}>Leave it silent</button>}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Underlines the words that were lost or added. */
function Marked({ line, words }: { line: string; words: string[] }) {
  const left = [...words]
  return line.split(/(\s+)/).map((part, i) => {
    const at = left.indexOf(toWords(part)[0] ?? '')
    if (at < 0) return part
    left.splice(at, 1)
    return <mark key={i}>{part}</mark>
  })
}

type Row = { n: number; state: 'working' | 'done' | 'hers' | 'same'; line?: string }

function LinkForm({ boxes, lang }: { boxes: Box[]; lang: Lang }) {
  const [his, setHis] = useState<Lang>(lang === 'ta-IN' ? 'hi-IN' : 'ta-IN')
  const [days, setDays] = useState<1 | 7 | 30>(7)
  const [guardian, setGuardian] = useState(false)
  const [ownVoice, setOwnVoice] = useState(false)
  const [shareCounts, setShareCounts] = useState(sharesCounts)
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const [made, setMade] = useState<Mine | null>(null)
  const carried = useRef(new Map<string, Carried>())
  const playsOwn = boxes.some((b) => b.plays === 'own')
  const talking = boxes.filter((b) => b.plays !== 'silent').length

  const make = async () => {
    setBusy(true)
    setSay('')
    const set = (n: number, row: Partial<Row>) => setRows((all) => all.map((r) => (r.n === n ? { ...r, ...row } : r)))
    const performed = boxes.map((b, i) => ({ b, n: i + 1 })).filter(({ b }) => b.plays === 'performed' && b.take)
    setRows(performed.map(({ b, n }) => ({ n, state: b.take!.lang === his ? 'same' : 'working' })))
    try {
      const across = new Map<number, Carried>()
      await Promise.all(performed.filter(({ b }) => b.take!.lang !== his).map(async ({ b, n }) => {
        const { line, lang, face, voice, sig } = b.take!
        // A box that already made it across is not asked for twice.
        const key = `${sig}:${his}`
        const c = carried.current.get(key) ?? (await api.carry({ line, lang, face, voice }, his)).carried
        carried.current.set(key, c)
        across.set(n, c)
        set(n, c.take ? { state: 'done', line: c.line } : { state: 'hers' })
      }))
      const stored = boxes.map((b, i): StoredBox => ({
        n: (i + 1) as 1 | 2 | 3,
        by: 'child',
        drawing: drawingOf(b),
        ...(b.mouth ? { mouth: b.mouth } : {}),
        plays: b.plays,
        lang: b.lang ?? lang,
        ...(b.line ? { line: b.line } : {}),
        take: b.plays === 'performed' ? b.take : null,
        carried: b.plays === 'performed' ? (across.get(i + 1) ?? null) : null,
        own: b.plays === 'own' ? b.own : null,
      }))
      const link = await api.makeComic({ boxes: stored, childLang: lang, elderLang: his, days, guardian, ownVoice, shareCounts })
      keepComic(link)
      setMade(link)
    } catch (e) {
      setSay(e instanceof ApiFail ? e.message : 'Something broke on our side. Your comic is safe.')
    } finally {
      setBusy(false)
    }
  }

  if (made) return <Link comic={made} his={his} />
  return (
    <section aria-labelledby="link">
      <h2 id="link">Make a private link</h2>
      <form onSubmit={(e) => { e.preventDefault(); void make() }}>
        <label className="field">
          <span>He reads and hears it in</span>
          <select value={his} onChange={(e) => setHis(e.target.value as Lang)}>
            {LANGS.map((l) => <option key={l} value={l}>{LANGUAGES[l].own} ({LANGUAGES[l].english})</option>)}
          </select>
          {!LANGUAGES[his].checkedOn && his !== 'en-IN' && <span className="hint">Not checked by a native speaker yet.</span>}
        </label>
        <fieldset className="days">
          <legend>The link lives for</legend>
          {([1, 7, 30] as const).map((d) => (
            <label key={d}><input type="radio" name="days" checked={days === d} onChange={() => setDays(d)} /> {d} {d === 1 ? 'day' : 'days'}</label>
          ))}
          <span className="hint">Then everything in it is deleted.</span>
        </fieldset>
        <label className="tick"><input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} /> <span>I am her parent or guardian, or this is my own comic.</span></label>
        {playsOwn && <label className="tick"><input type="checkbox" checked={ownVoice} onChange={(e) => setOwnVoice(e.target.checked)} /> <span>A box plays a real recording. He may hear it.</span></label>}
        <label className="tick"><input type="checkbox" checked={shareCounts} onChange={(e) => { setShareCounts(e.target.checked); setSharesCounts(e.target.checked) }} /> <span>Tell Sarvam's voice team when a feeling does not land. We add this comic's guesses, and each "Not like that" in this browser, to a public report: the face, what was heard, the language, the voice, the take and how many words were off. Never the words, the drawing or who you are.</span></label>
        <button type="submit" className="button" disabled={busy || !guardian || (playsOwn && !ownVoice) || talking === 0}>{busy ? 'Working…' : 'Make the link'}</button>
        {talking === 0 && <p className="hint">Every box is silent, so there is nothing to guess yet.</p>}
      </form>
      {rows.length > 0 && (
        <ol className="across" aria-live="polite">
          {rows.map((r) => (
            <li key={r.n}>
              <b>Box {r.n}</b>{' '}
              {r.state === 'working' ? `is being said in ${LANGUAGES[his].english}…`
                : r.state === 'same' ? 'needs no translation.'
                : r.state === 'hers' ? 'stays in her own words. We were not sure of the translation.'
                : <span lang={webLang(his)}>{r.line}</span>}
            </li>
          ))}
        </ol>
      )}
      {say && <p role="alert" className="alert">{say}</p>}
      {myComics().length > 0 && !busy && (
        <p className="hint">Made here before: {myComics().map((c, i) => <a key={c.id} href={`/c/${c.id}`}>comic {i + 1}</a>).reduce<React.ReactNode[]>((all, a) => (all.length ? [...all, ', ', a] : [a]), [])}</p>
      )}
    </section>
  )
}

function Link({ comic, his }: { comic: Mine; his: Lang }) {
  const url = `${location.origin}/c/${comic.id}`
  const [copied, setCopied] = useState(false)
  const [hello, setHello] = useState('')
  // The message is in his language, so he knows what the link is before he opens it.
  useEffect(() => void textIn(his).then((t) => setHello(t.hello)), [his])
  return (
    <section aria-labelledby="ready" className="ready">
      <div>
        <h2 id="ready">The link is ready.</h2>
        <p className="big">Send it to one person. It ends on {new Date(comic.expires).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}.</p>
        <label className="field"><span>Private link</span><input readOnly value={url} onFocus={(e) => e.target.select()} /></label>
        <div className="row">
          <button type="button" className="button" onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>{copied ? 'Copied' : 'Copy the link'}</button>
          <a className="quiet" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${hello}\n${url}`)}`}>Send on WhatsApp</a>
        </div>
        <div className="row">
          <a className="quiet" href={`/c/${comic.id}`}>Wait for his guesses</a>
          <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${comic.id}?as=him`}>Open his page yourself</a>
        </div>
        <p className="hint">Only this browser can see his guesses or delete the comic early. He will read it in {LANGUAGES[his].english}.</p>
      </div>
      <Qr url={url} label="The same link as a code for his phone's camera" />
    </section>
  )
}
