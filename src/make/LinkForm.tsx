import { useEffect, useRef, useState } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { bothNames, cleanName, hasNames, linkTag, type Names } from '../../shared/names.ts'
import { LANGS, type Carried, type Lang, type StoredBox, type Trace } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { keepComic, myComics, setSharesCounts, sharesCounts, type Mine } from '../keep.ts'
import { en, type Text } from '../text/en.ts'
import { dayIn, fill, langName, sayFail, textIn, useLang, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Curtain } from '../ui/Curtain.tsx'
import { Qr } from '../ui/Qr.tsx'
import { drawingOf, type About, type Box } from './draft.ts'

type Row = { n: number; state: 'working' | 'done' | 'stays' | 'same'; line?: string }
type Props = { boxes: Box[]; lang: Lang; about: About; onAbout(a: About): void }

/** Who it is for, how long it lives, and who said yes. Then the link. */
export function LinkForm({ boxes, lang, about, onAbout }: Props) {
  const t = useText()
  const page = useLang()
  const theirs = about.to ?? (lang === 'ta-IN' ? 'hi-IN' : 'ta-IN')
  const names = about.names ?? { from: '', to: '' }
  const [days, setDays] = useState<1 | 7 | 30>(7)
  const [guardian, setGuardian] = useState(false)
  const [ownVoice, setOwnVoice] = useState(false)
  const [shareCounts, setShareCounts] = useState(sharesCounts)
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const [made, setMade] = useState<{ comic: Mine; theirs: Lang; trace: Trace[] } | null>(null)
  const carried = useRef(new Map<string, { carried: Carried; trace: Trace[] }>())
  const playsOwn = boxes.some((b) => b.plays === 'own')
  const allSilent = boxes.every((b) => b.plays === 'silent')

  const make = async () => {
    setBusy(true)
    setSay('')
    const set = (n: number, row: Partial<Row>) => setRows((all) => all.map((r) => (r.n === n ? { ...r, ...row } : r)))
    const performed = boxes.map((b, i) => ({ b, n: i + 1 })).filter(({ b }) => b.plays === 'performed' && b.take)
    setRows(performed.map(({ b, n }) => ({ n, state: b.take!.lang === theirs ? 'same' : 'working' })))
    try {
      const across = new Map<number, Carried>()
      // One after the other: three at once is what makes the voice say "too many".
      for (const { b, n } of performed) {
        if (b.take!.lang === theirs) continue
        const { line, lang, face, voice, sig } = b.take!
        // A box that already made it across is not asked for twice.
        const key = `${sig}:${theirs}`
        const done = carried.current.get(key) ?? (await api.carry({ line, lang, face, voice }, theirs))
        carried.current.set(key, done)
        const c = done.carried
        across.set(n, c)
        set(n, c.take ? { state: 'done', line: c.line } : { state: 'stays' })
      }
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
      const link = await api.makeComic({ boxes: stored, childLang: lang, elderLang: theirs, days, guardian, ownVoice, shareCounts, back: !!about.back })
      const comic = hasNames(names) ? { ...link, names } : link
      keepComic(comic)
      onAbout({ sent: true, to: theirs, link: comic.id })
      setMade({ comic, theirs, trace: [...carried.current].flatMap(([key, done]) => (key.endsWith(`:${theirs}`) ? done.trace : [])) })
    } catch (e) {
      setSay(sayFail(e instanceof ApiFail ? e : { code: 'server', message: 'Something broke on our side. Your comic is safe.' }, t))
    } finally {
      setBusy(false)
    }
  }

  if (made) return <Link {...made} />
  const before = myComics()
  const call = (part: Partial<Names>) => onAbout({ names: { ...names, ...part } })
  return (
    <section aria-labelledby="link">
      <h2 id="link">{t.linkTitle}</h2>
      <form onSubmit={(e) => { e.preventDefault(); void make() }}>
        <div className="pair">
          <label className="field"><span>{about.back ? t.theirName : t.childName}</span><input value={about.back ? names.to : names.from} autoComplete="off" onChange={(e) => call(about.back ? { to: cleanName(e.target.value) } : { from: cleanName(e.target.value) })} /></label>
          {!about.back && <label className="field"><span>{t.theirName}</span><input value={names.to} autoComplete="off" onChange={(e) => call({ to: cleanName(e.target.value) })} /></label>}
          <p className="hint">{t.namesStay}</p>
        </div>
        <label className="field">
          <span>{t.theirLang}</span>
          <select value={theirs} onChange={(e) => onAbout({ to: e.target.value as Lang })}>
            {LANGS.map((l) => <option key={l} value={l}>{LANGUAGES[l].own}{l !== page && ` (${langName(l, page)})`}</option>)}
          </select>
        </label>
        <fieldset className="days">
          <legend>{t.lives}</legend>
          {([1, 7, 30] as const).map((d) => (
            <label key={d}><input type="radio" name="days" checked={days === d} onChange={() => setDays(d)} /> {d === 1 ? t.day : fill(t.days, { n: d })}</label>
          ))}
          <span className="hint">{t.thenGone}</span>
        </fieldset>
        <label className="tick"><input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} /> <span>{t.guardian}</span></label>
        {playsOwn && <label className="tick"><input type="checkbox" checked={ownVoice} onChange={(e) => setOwnVoice(e.target.checked)} /> <span>{t.tapeTick}</span></label>}
        <label className="tick"><input type="checkbox" checked={shareCounts} onChange={(e) => { setShareCounts(e.target.checked); setSharesCounts(e.target.checked) }} /> <span>{t.share} <small>{t.shareWhat}</small></span></label>
        {t !== en && !LANGUAGES[page].checkedOn && <InEnglish tape={playsOwn} text={t} />}
        <button type="submit" className="button" disabled={busy || !guardian || (playsOwn && !ownVoice) || allSilent}>{busy ? t.working : t.makeLink}</button>
        {allSilent && <p className="hint">{t.allSilent}</p>}
      </form>
      {rows.length > 0 && (
        <ol className="across" aria-live="polite">
          {rows.map((r) => (
            <li key={r.n}>
              <b>{fill(t.box, { n: r.n })}</b>{' '}
              {r.state === 'working' ? fill(t.crossing, { lang: langName(theirs, page) })
                : r.state === 'same' ? t.sameLang
                : r.state === 'stays' ? t.staysOwn
                : <span lang={webLang(theirs)}>{r.line}</span>}
            </li>
          ))}
        </ol>
      )}
      {say && <Alert>{say}</Alert>}
      {before.length > 0 && !busy && (
        <p className="hint before">
          {t.madeBefore}: {before.map((c, i) => <a key={c.id} href={`/c/${c.id}`}>{c.names ? bothNames(c.names) : fill(t.comicN, { n: i + 1 })}</a>)}
        </p>
      )}
    </section>
  )
}

/** Nobody should agree to a sentence that only a machine has translated. The English one is a tap away. */
function InEnglish({ tape, text }: { tape: boolean; text: Text }) {
  return (
    <details className="in-english">
      <summary>{text.notChecked} <span lang="en">Read it in English</span></summary>
      <div lang="en">
        <p>{en.guardian}</p>
        {tape && <p>{en.tapeTick}</p>}
        <p>{en.share} {en.shareWhat}</p>
      </div>
    </details>
  )
}

function Link({ comic, theirs, trace }: { comic: Mine; theirs: Lang; trace: Trace[] }) {
  const t = useText()
  const page = useLang()
  const tag = linkTag(theirs, comic.names)
  const url = `${location.origin}/c/${comic.id}${tag}`
  const [copied, setCopied] = useState(false)
  const [hello, setHello] = useState('')
  // The message is in the reader's language, so the link explains itself before it is opened.
  useEffect(() => void textIn(theirs).then((text) => setHello(text.hello)), [theirs])
  // The form above was long. The link must not be off the screen.
  const top = useRef<HTMLElement>(null)
  // The newest browsers give a promise back here, which is not a way to undo an effect.
  useEffect(() => void top.current?.scrollIntoView({ block: 'start' }), [])
  const message = [comic.names ? bothNames(comic.names) : '', hello, url].filter(Boolean).join('\n')
  return (
    <section ref={top} aria-labelledby="ready" className="ready">
      <div>
        <h2 id="ready">{t.linkReady}</h2>
        {comic.names && <p className="names">{bothNames(comic.names)}</p>}
        <p className="big">{fill(t.sendOne, { date: dayIn(page, comic.expires) })}</p>
        <label className="field"><span>{t.privateLink}</span><input readOnly value={url} onFocus={(e) => e.target.select()} /></label>
        <div className="row">
          <a className="button" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`}>{t.whatsapp}</a>
          <button type="button" className="quiet" aria-live="polite" onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>{copied ? t.copied : t.copy}</button>
        </div>
        <div className="row">
          <a className="quiet" href={`/c/${comic.id}`}>{t.waitHere}</a>
          <a className="quiet" target="_blank" rel="noreferrer" href={`/c/${comic.id}?look=1${tag}`}>{t.openTheirs}</a>
        </div>
        <p className="hint">{t.onlyHere}</p>
        <Curtain trace={trace} />
      </div>
      <Qr url={url} label={t.qr} />
    </section>
  )
}
