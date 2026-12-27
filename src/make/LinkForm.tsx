import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { bothNames, cleanName, hasNames, type Names } from '../../shared/names.ts'
import { LANGS, type Lang, type StoredBox } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { Envelope } from '../comic/Envelope.tsx'
import type { Loaded } from '../sound.ts'
import { keepComic, myComics, setSharesCounts, sharesCounts } from '../keep.ts'
import { en, type Text } from '../text/en.ts'
import { dayIn, fill, langName, sayFail, useLang, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import type { Crossed } from './Across.tsx'
import { drawingOf, type About, type Box } from './draft.ts'
import { toCarry, type Going } from './going.ts'
import { andStill, Look, StillSame, type Carry } from './Look.tsx'
import type { Made } from './Ready.tsx'
import './letter.css'

type Props = { boxes: Box[]; lang: Lang; about: About; onAbout(a: About): void; onMade(m: Made): void; play(s: Promise<Loaded>): Promise<boolean>; children?: ReactNode }

const DAY = 86_400_000

/** Who it is for, how long it lives, and who said yes. Whatever is chosen is written on the letter beside it at once. */
export function LinkForm({ boxes, lang, about, onAbout, onMade, play, children }: Props) {
  const t = useText()
  const page = useLang()
  /** Nobody is guessed to speak Tamil. Until it is chosen, the letter has no language and does not go. */
  const theirs = about.to
  const names = about.names ?? { from: '', to: '' }
  const [days, setDays] = useState<1 | 7 | 30>(7)
  const [guardian, setGuardian] = useState(false)
  const [ownVoice, setOwnVoice] = useState(false)
  const [shareCounts, setShareCounts] = useState(sharesCounts)
  const [across, setAcross] = useState(new Map<string, Carry>())
  /** Boxes whose line is being changed. The link waits for them. */
  const [open, setOpen] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const looks = useRef<HTMLElement>(null)
  const playsOwn = boxes.some((b) => b.plays === 'own')
  const allSilent = boxes.every((b) => b.plays === 'silent')
  const noFaces = !allSilent && boxes.every((b) => b.plays !== 'performed')
  const notYet = busy || !theirs || !guardian || (playsOwn && !ownVoice) || allSilent

  /** Boxes whose words have to be carried into his language. What was changed since is a new one: a take by its seal, the words under a recording by themselves. */
  const crossing = boxes.map((b, i) => toCarry(b, i + 1, lang)).filter((x): x is Going => !!theirs && !!x && x.said.lang !== theirs)
  const keyOf = (x: Going) => `${x.key}:${theirs}`
  const seen = crossing.length > 0 && crossing.every((x) => across.has(keyOf(x)))
  /** Something has crossed, so there is something to compare. */
  const crossed = seen && crossing.some((x) => { const { carried, maybe } = across.get(keyOf(x))!; return carried.guard.passed || !!maybe })
  /** Why the button is still pale, in the order of the form. */
  const missing = !theirs ? t.pickLang : !guardian || (playsOwn && !ownVoice) ? t.tickFirst : null
  // The answers come in below the form, so the page goes there with the one who asked.
  const carrying = busy && !seen && crossing.length > 0
  useEffect(() => { if (carrying) looks.current?.scrollIntoView({ block: 'start' }) }, [carrying])
  const put = (x: Going, got: Carry) => setAcross((all) => new Map(all).set(keyOf(x), got))

  /** Says what went wrong, or nothing. */
  const trying = async (work: () => Promise<void>): Promise<string | null> => {
    try {
      await work()
      return null
    } catch (e) {
      return sayFail(e instanceof ApiFail ? e : { code: 'server', message: 'Something broke on our side. Your comic is safe.' }, t)
    }
  }
  const go = async (work: () => Promise<void>) => {
    setBusy(true)
    setSay((await trying(work)) ?? '')
    setBusy(false)
  }

  const carry = async (theirs: Lang) => {
    // One after the other: three at once is what makes the voice say "too many". A box that already made it across is not asked for twice.
    for (const x of crossing) {
      if (!across.has(keyOf(x))) put(x, await api.carry(x.said, theirs))
    }
  }

  const make = async (theirs: Lang) => {
    const got = (n: number) => crossing.filter((x) => x.n === n).map((x) => across.get(keyOf(x)))[0]
    const stored = boxes.map((b, i): StoredBox => ({
      n: (i + 1) as 1 | 2 | 3,
      by: 'child',
      drawing: drawingOf(b),
      ...(b.mouth ? { mouth: b.mouth } : {}),
      plays: b.plays,
      lang: b.lang ?? lang,
      ...(b.line ? { line: b.line } : {}),
      take: b.plays === 'performed' ? b.take : null,
      carried: got(i + 1)?.carried ?? null,
      own: b.plays === 'own' ? b.own : null,
    }))
    const link = await api.makeComic({ boxes: stored, childLang: lang, elderLang: theirs, days, guardian, ownVoice, shareCounts, back: !!about.back })
    const comic = hasNames(names) ? { ...link, names } : link
    keepComic(comic)
    onAbout({ sent: true, to: theirs, link: comic.id })
    const crossed = boxes.map((b, i): Crossed => {
      const c = got(i + 1)?.carried
      const own = b.line ? { line: b.take?.line ?? b.line, lang: b.take?.lang ?? b.lang ?? lang } : {}
      if (c?.take) return { n: i + 1, state: 'done', line: c.line, lang: theirs }
      if (b.plays === 'own' && c?.guard.passed) return { n: i + 1, state: 'tape', line: c.line, lang: theirs }
      return { n: i + 1, state: b.plays === 'own' ? 'tape' : b.plays === 'silent' ? 'silent' : c ? (got(i + 1)!.chosen ? 'same' : 'stays') : 'same', ...own }
    })
    onMade({ comic, theirs, crossed, trace: crossing.flatMap((x) => across.get(keyOf(x))?.trace ?? []) })
  }

  const before = myComics()
  const ends = t.sendOne.split(/(?<=[.।])\s+/).find((s) => s.includes('{date}')) ?? '{date}'
  const call = (part: Partial<Names>) => onAbout({ names: { ...names, ...part } })
  return (
    <section aria-labelledby="link" className="letter-desk">
      <div className="letter-sheet">
        <Envelope boxes={[{ n: 1, drawing: drawingOf(boxes[0]!), mouth: boxes[0]!.mouth }]} names={names}>
          {theirs && <p key={theirs} className="env-tongue" lang={webLang(theirs)}>{LANGUAGES[theirs].own}</p>}
          <p key={days} className="env-ends">{fill(ends, { date: dayIn(page, Date.now() + days * DAY) })}</p>
        </Envelope>
      </div>
      <h2 id="link">{t.linkTitle}</h2>
      <form onSubmit={(e) => { e.preventDefault(); if (theirs) void go(() => (crossing.length ? carry(theirs) : make(theirs))) }}>
        <div className="pair">
          <label className="field"><span>{about.back ? t.theirName : t.childName}</span><input value={about.back ? names.to : names.from} autoComplete="off" onChange={(e) => call(about.back ? { to: cleanName(e.target.value) } : { from: cleanName(e.target.value) })} /></label>
          {!about.back && <label className="field"><span>{t.theirName}</span><input value={names.to} autoComplete="off" onChange={(e) => call({ to: cleanName(e.target.value) })} /></label>}
          <p className="hint">{t.nameHelps} {t.namesStay}</p>
        </div>
        <label className="field">
          <span>{t.theirLang}</span>
          <select value={theirs ?? ''} onChange={(e) => onAbout({ to: e.target.value as Lang })}>
            {!theirs && <option value="" disabled>{t.pickLang}</option>}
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
        {t !== en && !LANGUAGES[page].checkedOn && <InEnglish tape={playsOwn} text={t} />}
        {!seen && <button type="submit" className="button" aria-busy={busy} disabled={notYet}>{busy ? t.working : crossing.length ? t.lookFirst : t.makeLink}</button>}
        {!busy && !seen && (missing ?? (allSilent && t.allSilent)) && <p className="hint" role="status">{missing ?? t.allSilent}</p>}
        {noFaces && <p className="hint">{t.noFaces}</p>}
        <details className="fold-more">
          <summary>{t.more}</summary>
          <label className="tick"><input type="checkbox" checked={shareCounts} onChange={(e) => { setShareCounts(e.target.checked); setSharesCounts(e.target.checked) }} /> <span>{t.share} <small>{t.shareWhat}</small></span></label>
          {children}
        </details>
      </form>
      {theirs && crossing.length > 0 && (busy || seen) && (
        <section ref={looks} className="looks" aria-labelledby="looks">
          {crossed ? <StillSame heading /> : <h3 id="looks">{t.theyHear}</h3>}
          <ol className="across" aria-live="polite">
            {crossing.map((x) => {
              const { n } = x
              const got = across.get(keyOf(x))
              if (!got) return <li key={n}><b>{fill(t.box, { n })}</b><small>{fill(t.crossing, { lang: langName(theirs, page) })}</small></li>
              return <Look key={`${n}${got.carried.sig}`} n={n} said={x.said} tape={x.tape} mine={!!about.back} got={got} theirs={theirs} play={play}
                onEditing={(now) => setOpen((all) => [...all.filter((x) => x !== n), ...(now ? [n] : [])])}
                onHis={(his) => trying(async () => put(x, andStill(got, await api.carry(x.said, theirs, his), his)))} />
            })}
          </ol>
          {seen && <button type="button" className="button" aria-busy={busy} disabled={notYet || open.length > 0} onClick={() => void go(() => make(theirs))}>{busy ? t.working : crossed ? t.yesLink : t.makeLink}</button>}
          {seen && open.length > 0 && <p className="hint" role="status">{t.finishFirst}</p>}
        </section>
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
