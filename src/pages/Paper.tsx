import { useEffect, useMemo, useRef, useState } from 'react'
import { cleanLine } from '../../shared/line.ts'
import { LANGUAGES, langOf, webLang } from '../../shared/languages.ts'
import { writtenName } from '../../shared/sheet.ts'
import { LANGS, LIMITS, type Face, type Lang, type Trace } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { emptyBox, hasInk, loadDraft, saveDraft } from '../make/draft.ts'
import { asCutOut, asPng, openPhoto, readSheet } from '../paper/photo.ts'
import type { NoSheet } from '../paper/scan.ts'
import { EXAMPLE } from '../paper/example.ts'
import { Sheet } from '../paper/Sheet.tsx'
import { keep, kept } from '../store.ts'
import { Crayon } from '../stage/Crayon.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Curtain } from '../ui/Curtain.tsx'
import { FacePicker } from '../ui/faces.tsx'
import { Brand } from '../ui/Brand.tsx'
import { Foot } from '../ui/Foot.tsx'
import { Icon } from '../ui/icons.tsx'

const TROUBLE: Record<NoSheet, string> = {
  'three-corners': 'I can see three corners. Try again a little higher.',
  'no-corners': 'I cannot see the four black corners. Hold the phone flat above the sheet, with all of it in view.',
  'other-paper': 'This is not our sheet. Print the one on this page, or draw on the screen.',
}

type Row = { image: string | null; line: string; face: Face | null; written: { png: Blob; seen: string } | null }

/** From a photo of real paper to a comic that is ready to be touched. */
export function Paper() {
  const [lang, setLang] = useState<Lang>(() => loadDraft().lang)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const [made, setMade] = useState(false)

  const take = async (photo: Blob | (() => Promise<Blob>), isMade = false) => {
    setBusy(true)
    setSay('')
    try {
      const found = await readSheet(await openPhoto(typeof photo === 'function' ? await photo() : photo))
      if ('none' in found) return setSay(TROUBLE[found.none])
      if (found.cuts.every((c) => !c.drawing)) return setSay('The three boxes on this sheet are empty. If they are not, press harder with the crayon or take the photo in brighter light.')
      setRows(await Promise.all(found.cuts.map(async ({ drawing, face, written }) => {
        const png = written && (await asPng(written))
        return { image: drawing && asCutOut(drawing), line: '', face, written: png && { png, seen: URL.createObjectURL(png) } }
      })))
      setMade(isMade)
      scrollTo(0, 0)
    } catch {
      setSay('That photo could not be opened. Try another one.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page paper-page">
      <header className="top">
        <Brand />
        <label className="speaks">
          <span>The child speaks</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {LANGS.map((l) => <option key={l} value={l} lang={webLang(l)}>{LANGUAGES[l].own}</option>)}
          </select>
        </label>
      </header>
      <main>
        {rows ? <Found made={made} rows={rows} lang={lang} onChange={(part) => setRows((now) => now && part(now))} onAgain={() => setRows(null)} /> : <Start busy={busy} say={say} onPhoto={(p) => void take(p)} onSample={() => void take(async () => (await fetch('/paper/made-photo.jpg')).blob(), true)} />}
      </main>
      <Foot />
    </div>
  )
}

const PRINTED = 'td.printed'

function Start({ busy, say, onPhoto, onSample }: { busy: boolean; say: string; onPhoto(p: Blob): void; onSample(): void }) {
  /** Who has printed it comes back with a phone, so then the photo is the next step. */
  const [printed, setPrinted] = useState(() => kept(PRINTED) === 'yes')
  return (
    <div className="paper-start">
      <div className="paper-words">
        <h1>Draw it on real paper.</h1>
        <p className="big">Print the sheet. The child draws three boxes and circles a face for each. You write what they say. A photo of it becomes a comic that talks.</p>
        <div className="paper-ways">
          <button type="button" className={`button${printed ? ' white' : ''}`} onClick={() => { print(); keep(PRINTED, 'yes'); setPrinted(true) }}><b>1</b> Print the sheet</button>
          <label className={`button${printed ? '' : ' white'}${busy ? ' busy' : ''}`}>
            <input type="file" accept="image/*" className="unseen" aria-busy={busy} disabled={busy} onChange={(e) => { const [f] = e.target.files ?? []; e.target.value = ''; if (f) onPhoto(f) }} />
            <b>2</b> <Icon name="photo" /> {busy ? 'Looking for the corners…' : 'Take a photo of it'}
          </label>
          <p className="hint">Hold the phone flat above the sheet, with all four black corners in view. The photo stays in this browser.</p>
          {say && <Alert>{say}</Alert>}
          <button type="button" className="quiet" disabled={busy} onClick={onSample}>No printer? Try our sample sheet</button>
        </div>
        <p className="hint">Or <a href="/make">draw on the screen</a>.</p>
      </div>
      <div className="sheet-desk">
        <Sheet />
        <div className="example" aria-hidden="true"><Crayon picture={EXAMPLE} wait={500} /></div>
        <p className="hint">The first box is an example. The printed sheet is empty.</p>
      </div>
    </div>
  )
}

type FoundProps = { made: boolean; rows: Row[]; lang: Lang; onChange(part: (now: Row[]) => Row[]): void; onAgain(): void }

function Found({ made, rows, lang, onChange, onAgain }: FoundProps) {
  const [state, setState] = useState<'ask' | 'reading' | 'read' | 'failed'>('ask')
  const [say, setSay] = useState('')
  const [trace, setTrace] = useState<Trace[]>([])
  const written = rows.flatMap(({ written }, i) => (written ? [{ name: writtenName(i), ...written }] : []))
  const drawings = rows.filter((r) => r.image).length
  const old = useMemo(() => loadDraft().boxes.some(hasInk), [])
  const change = (n: number, part: Partial<Row>) => onChange((now) => now.map((r, i) => (i === n ? { ...r, ...part } : r)))

  /** Another photo may be on the page by the time the lines of this one come back. */
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => void (alive.current = false)
  }, [])

  const read = async () => {
    setState('reading')
    setSay('')
    try {
      const { lines, trace } = await api.paper(written, lang)
      if (!alive.current) return
      // Words typed while waiting are kept.
      onChange((now) => now.map((r, i) => ({ ...r, line: r.line || lines[i] || '' })))
      setTrace(trace)
      setState('read')
    } catch (e) {
      if (!alive.current) return
      setSay(e instanceof ApiFail ? e.message : 'The lines could not be read. Type them here.')
      setState('failed')
    }
  }

  const go = () => {
    const boxes = rows.map(({ image, line, face }) => {
      const words = cleanLine(line, lang).line
      return { ...emptyBox(), ...(image ? { image, step: 'touch' as const } : {}), line: words, lang: words ? langOf(words, lang) : undefined, face: words ? face : null }
    })
    saveDraft({ lang, boxes, at: 0, about: { ...loadDraft().about, sent: false, back: false } })
    location.assign('/make')
  }

  return (
    <div className="paper-found">
      <h1>{drawings === 3 ? 'Three drawings, straight from the paper.' : `${drawings} of 3 boxes ${drawings === 1 ? 'has' : 'have'} a drawing.`}</h1>
      {made && <p className="hint">This sample was made on a computer. Your own sheet works the same way.</p>}
      {written.length > 0 && state !== 'read' && (
        <section className="goes-out" aria-labelledby="sent">
          <div className="stack">
            <h2 id="sent">{written.length === 1 ? 'Only this line goes out to be read.' : 'Only these lines go out to be read.'}</h2>
            <p>Sarvam's Document AI reads the handwriting and may keep these pictures for up to 45 days. The drawings stay in this browser.</p>
            <div className="row">
              <button type="button" className="button" disabled={state === 'reading'} onClick={() => void read()}>{state === 'reading' ? 'Munshi is reading…' : state === 'failed' ? 'Try again' : 'Read the handwriting'}</button>
              <span className="hint">Or type the lines below.</span>
            </div>
            {say && <Alert>{say}</Alert>}
          </div>
          <ul className="strips">{written.map(({ name, seen }) => <li key={name}><img src={seen} alt={`The handwriting beside box ${name.replace(/\D/g, '')}`} /></li>)}</ul>
        </section>
      )}
      <ol className="found">
        {rows.map((row, i) => (
          <li key={i}>
            <FoundBox n={i + 1} row={row} lang={lang} onChange={(p) => change(i, p)} />
          </li>
        ))}
      </ol>
      <div className="row">
        <button type="button" className="button" disabled={state === 'reading'} onClick={go}>Bring them to life <Icon name="next" /></button>
        <button type="button" className="quiet" onClick={onAgain}>Another photo</button>
      </div>
      {old && <p className="hint">This takes the place of the comic you started here before.</p>}
      <Curtain trace={trace} />
    </div>
  )
}

function FoundBox({ n, row, lang, onChange }: { n: number; row: Row; lang: Lang; onChange(p: Partial<Row>): void }) {
  const drawing = useMemo(() => ({ strokes: [], ...(row.image ? { image: row.image } : {}) }), [row.image])
  return (
    <>
      <div className="paper">{row.image ? <Performer atOnce drawing={drawing} face={null} playing={null} /> : <p className="empty">Nothing is drawn here. It can be drawn on the screen.</p>}</div>
      <label className="field">
        <span>Box {n}: the words</span>
        <textarea rows={2} lang={webLang(lang)} maxLength={LIMITS.line} value={row.line} placeholder={row.written ? '' : 'Nobody talks here'} onChange={(e) => onChange({ line: e.target.value })} />
      </label>
      <FacePicker family={lang} label={`The face for box ${n}`} keys={false} chosen={row.face} onPick={(face) => onChange({ face })} />
      {!row.face && <p className="hint">We could not tell which face is circled. Pick it here.</p>}
    </>
  )
}
