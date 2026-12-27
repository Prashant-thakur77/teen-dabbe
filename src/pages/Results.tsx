import { useCallback, useEffect, useState } from 'react'
import { readActed } from '../../shared/acted.ts'
import { share, wilson, type Tally } from '../../shared/count.ts'
import { recountEleven } from '../../shared/recount.ts'
import { LISTENING, mostMixedUp, readEleven, readPanel, tally, whatPeopleHeard, type Count, type Heard } from '../../shared/evidence.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { FACES, LANGS, type Face } from '../../shared/types.ts'
import { api } from '../api.ts'
import { FaceIcon, faceWord } from '../ui/faces.tsx'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { Performer } from '../stage/Performer.tsx'
import { LABELS } from '../../shared/label.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Checks } from '../results/Checks.tsx'
import { EarGame } from '../results/EarGame.tsx'
import '../results/results.css'

const PANEL = readPanel(LISTENING.rows)
const ELEVEN = readEleven()
const AGAIN = recountEleven()
const ACTED = readActed()
/** Under this many guesses a share would mislead, so only the counts are shown. */
const ENOUGH = 20

const inTen = (t: Tally) => (share(t) * 10).toFixed(1).replace(/\.0$/, '')
const percent = (n: number) => `${Math.round(n * 100)}%`
const range = (t: Tally) => {
  const { low, high } = wilson(t.right, t.total)
  return `${percent(low)} to ${percent(high)}`
}

type Live = Awaited<ReturnType<typeof api.results>>

export function Results() {
  const [live, setLive] = useState<Live | null | 'away'>(null)
  const [mine, setMine] = useState(0)
  const onCounted = useCallback(() => setMine((n) => n + 1), [])
  useEffect(() => {
    api.results().then(setLive, () => setLive('away'))
  }, [])
  const tested = PANEL.listeners > 0
  const counted = live && live !== 'away' ? tally(live.visitors).total + mine : mine
  return (
    <div className="site">
      <Header here="/results" />
      <main className="results">
        <EarGame title="Can you hear a feeling that nobody told you about?" onCounted={onCounted} foot={<Visits live={live} mine={mine} />} />
        {tested ? <Tested /> : <Proof />}
        {tested && <ByFace title="By feeling" heard={PANEL.heard} />}
        {tested && <Instead heard={PANEL.heard} title="What they heard instead" />}
        <Visitors live={live} />
        <Languages />
        <Checks />
      </main>
      <SiteFoot short asks={<Asks who="elephant" name="The elephant" means="Who else will listen?" note={<Strokes n={counted} />} ground="var(--teal-pale)">{(p) => <Performer printed drawing={DRAWINGS.elephant} mouth={MOUTHS.elephant} face={null} playing={p} />}</Asks>} />
    </div>
  )
}

function Tested() {
  return (
    <section className="tenths" aria-labelledby="tenths">
      <h2 id="tenths">Known {inTen(PANEL.heard.latest)} times in 10 when it is performed, {inTen(PANEL.heard.flat)} when it is read</h2>
      <Ten name="Performed voice" n={share(PANEL.heard.latest) * 10} colour="#7fb0ff" />
      <Ten name="Plain voice" n={share(PANEL.heard.flat) * 10} colour="var(--orange)" />
      <Ten name="Pure guessing" n={2.5} colour="#8d93c4" />
      <p>{PANEL.listeners} adults who understand Hindi each heard twelve lines once or twice: six performed, six plain. They were not told which.</p>
    </section>
  )
}

/** One bend from point to point, the way her hand went. */
const bend = (p: number[]) => p.reduce((d, x, i) => i % 2 || i === 0 ? d : `${d}Q${p[i - 2]} ${p[i - 1]} ${(p[i - 2]! + x) / 2} ${(p[i - 1]! + p[i + 1]!) / 2}`, `M${p[0]} ${p[1]}`) + `L${p.at(-2)} ${p.at(-1)}`
const her = DRAWINGS.elephant.strokes.map((s) => s.p)
const back = (p: number[]) => p.map((_, i) => p[p.length - 2 - i + (i % 2) * 2]!)
/** Far to near, each shape on paper, so nothing shows through that she drew something over. */
const SHAPES = [her[9]!, her[10]!, her[1]!, [...her[5]!, ...her[7]!, ...back(her[6]!)], her[2]!, her[20]!].map(bend)
const LINES = [15, 16, 17, 18, 8, 19].map((i) => bend(her[i]!)).join('')

/** Before the test: its label as a printer pulls it first, all lines and no ink. */
function Proof() {
  return (
    <section className="proof" aria-labelledby="proof">
      <div className="proof-say">
        <h2 id="proof">Still to come: the listening test</h2>
        <p className="lead">It has not run yet. Adults who understand Hindi will hear twelve lines, six performed and six plain, and nobody tells them which.</p>
        <p>Then these boxes fill from their raw guesses. Pure guessing already has its ink: with four faces, one in four is luck.</p>
        <Ten name="Performed voice" n={null} colour="" />
        <Ten name="Plain voice" n={null} colour="" />
        <Ten name="Pure guessing" n={2.5} colour="#8d93c4" />
      </div>
      <div className="proof-label" aria-hidden="true">
        <Rays />
        <Sun />
        <svg className="proof-figure" viewBox="0 0 1000 1000">{SHAPES.map((d) => <path className="covers" key={d} d={d} />)}<path d={LINES} /><circle cx={her[4]![0]} cy={her[4]![1]} r="13" /></svg>
        <p lang="hi" className="print" data-word={LABELS.elephant.hi}>{LABELS.elephant.hi}</p>
      </div>
    </section>
  )
}

/** The elephant counts the guesses the way it can: a stroke for each, and every fifth one across. */
function Strokes({ n }: { n: number }) {
  if (n === 0) return null
  const shown = Math.min(n, 25)
  return (
    <span className="strokes">
      <svg viewBox={`0 0 ${Math.ceil(shown / 5) * 66} 48`} aria-hidden="true">
        {Array.from({ length: shown }, (_, i) => {
          const x = Math.floor(i / 5) * 66 + 8
          return <path key={i} d={i % 5 === 4 ? `M${x - 5} 37l55-26` : `M${x + (i % 5) * 13} ${6 + ((i * 7) % 4)}l${(i % 3) - 1} 34`} />
        })}
      </svg>
      <span>{n} {n === 1 ? 'guess' : 'guesses'} so far</span>
    </span>
  )
}

/** Ten boxes for ten guesses, filled as far as they were right. */
function Ten({ name, n, colour }: { name: string; n: number | null; colour: string }) {
  return (
    <div className={`tenths-row${n === null ? ' no-ink' : ''}`}>
      <span>{name}</span>
      <div className="tenths-boxes" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--full': Math.max(0, Math.min(1, (n ?? 0) - i)), '--col': colour } as React.CSSProperties} />)}</div>
      <b>{n === null ? '?' : n.toFixed(1).replace(/\.0$/, '')}</b>
    </div>
  )
}

function Bar({ of, kind }: { of: Tally; kind: 'latest' | 'flat' }) {
  const enough = of.total >= ENOUGH
  return (
    <div className="bar-row">
      <span className="bar-track" aria-hidden="true"><span className={`bar ${kind}`} style={{ width: percent(share(of)) }} /></span>
      <span>{of.right} of {of.total}{enough && <span className="second">, probably {range(of)}</span>}</span>
    </div>
  )
}

const Key = () => (
  <p className="key"><span><i className="latest" /> Performed voice</span> <span><i className="flat" /> Plain voice</span></p>
)

function ByFace({ title, heard }: { title: string; heard: Heard }) {
  const rows = [{ name: 'All four', latest: heard.latest, flat: heard.flat }, { name: 'Without laughing', ...heard.noLaugh }, ...heard.byFace.map((f) => ({ name: f.face, latest: f.latest, flat: f.flat }))]
  return (
    <section className="sheet-part">
      <h2>{title}</h2>
      <Key />
      <table className="by-face">
        <thead><tr><th scope="col">Feeling</th><th scope="col">Heard right</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.name}>
              <th scope="row">{i < 2 ? r.name : <><FaceIcon face={r.name as 'sad'} /> {faceWord(r.name as 'sad')}</>}</th>
              <td>
                <span className="unseen">Performed voice: </span><Bar of={r.latest} kind="latest" />
                <span className="unseen">Plain voice: </span><Bar of={r.flat} kind="flat" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">The range shows where the true share probably lies, at 95%. Few listeners make it wide. A performed laugh ends in the sound of a laugh, so it is easier than acting. That is why the count without it stands apart.</p>
    </section>
  )
}

const FaceHead = ({ face }: { face: Face }) => <th scope="col"><FaceIcon face={face} /><br /><span>{faceWord(face)}</span></th>

/** One small box for each case, filled when it went right. */
const Cells = ({ n, of }: { n: number; of: number }) => <span className="cells" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>

/** Rows are the feeling she meant, columns what people heard. */
function Instead({ heard, title }: { heard: Heard; title: string }) {
  const totals = Object.fromEntries(FACES.map((m) => [m, FACES.reduce((s, h) => s + heard.instead[m][h], 0)]))
  const mixed = mostMixedUp(heard.instead)
  return (
    <section className="sheet-part in-pink beside">
      <div>
        <h2>{title}</h2>
        <p>Performed voice only. Read across: when the face was angry, how many heard angry, sad, laughing or whispering?</p>
        {mixed && <p className="big">Most often mixed up: <b>{faceWord(mixed.meant)}</b> heard as <b>{faceWord(mixed.heard)}</b>, {mixed.n} times out of {mixed.of}.</p>}
      </div>
      <div className="wide-table">
        <table className="instead">
          <thead>
            <tr><td /><th scope="colgroup" colSpan={4}>Heard</th></tr>
            <tr><th scope="col">Meant</th>{FACES.map((f) => <FaceHead face={f} key={f} />)}</tr>
          </thead>
          <tbody>
            {FACES.map((m) => (
              <tr key={m}>
                <th scope="row"><FaceIcon face={m} /> <span>{faceWord(m)}</span></th>
                {FACES.map((h) => {
                  const n = heard.instead[m][h]
                  const part = totals[m] ? n / totals[m]! : 0
                  return <td key={h} className={m === h ? 'hit' : ''}><span className="dot" style={{ width: `${10 + 44 * Math.sqrt(part)}px`, opacity: n ? 1 : 0 }} aria-hidden="true" /><b>{n || '–'}</b></td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** How many guesses there are, in one line beside the six boxes. `mine` came in after the count was read. */
function Visits({ live, mine }: { live: Live | null | 'away'; mine: number }) {
  if (live === null) return <p>Counting the visitors…</p>
  if (live === 'away') return <p>The live count is out of reach right now. The rest of this page still stands.</p>
  const before = tally(live.visitors).total
  const total = before + mine
  if (total === 0) return <p>No counted guesses yet. Yours will be the first.</p>
  const yours = mine === 0 ? '' : mine < total ? `, ${mine} of them yours` : total === 1 ? ', and it is yours' : ', all of them yours'
  return (
    <>
      <p>{total} {total === 1 ? 'guess' : 'guesses'} counted so far{yours}.</p>
      {before > 0 && <File />}
    </>
  )
}

const File = () => <p>Every guess that missed, in one file: <a href="/api/report.csv">spreadsheet</a> or <a href="/api/report.json">JSON</a>.</p>

function Visitors({ live }: { live: Live | null | 'away' }) {
  if (live === null || live === 'away') return null
  const heard = whatPeopleHeard(live.visitors)
  return (
    <>
      {tally(live.visitors).total > 0 && (
        <section className="sheet-part in-mango">
          <h2>Visitors to this page</h2>
          <p>Anyone can play, so this is kept apart from the test.</p>
          <Key />
          <Bar of={heard.latest} kind="latest" />
          <Bar of={heard.flat} kind="flat" />
          {heard.neutral.total > 0 && <p>With words that fit any feeling, such as "It is raining", performed: {heard.neutral.right} of {heard.neutral.total} heard right.</p>}
        </section>
      )}
      <Families counts={live.family} />
    </>
  )
}

function Families({ counts }: { counts: Count[] }) {
  if (counts.length === 0) return null
  return (
    <section className="sheet-part">
      <h2>Families who chose to be counted</h2>
      <table className="plain-table">
        <thead><tr><th scope="col">Language he heard</th><th scope="col">Faces known</th></tr></thead>
        <tbody>
          {LANGS.filter((l) => counts.some((c) => c.lang === l)).map((l) => {
            const t = tally(counts, (c) => c.lang === l)
            return <tr key={l}><th scope="row">{LANGUAGES[l].english}{!LANGUAGES[l].checkedOn && l !== 'en-IN' && l !== 'hi-IN' && <span className="second"> (page not checked by a native speaker yet)</span>}</th><td>{t.right} of {t.total}</td></tr>
          })}
        </tbody>
      </table>
    </section>
  )
}

/** Rows are languages, columns feelings. A cell says for how many of three lines every word came back. */
/** What a phone shows of the table: only the clips that lost a word. The rest is one line, and the whole table comes when asked for. */
const LOST = ELEVEN?.byLang.map((l) => ({ lang: LANGUAGES[l.lang].english, at: [...FACES.map((f) => ({ how: f as Face | null, of: l.byFace[f] })), { how: null, of: l.flat }].filter((c) => c.of.right < c.of.total) })) ?? []

function Languages() {
  const [all, setAll] = useState(false)
  if (!ELEVEN) return null
  const whole = LOST.filter((l) => l.at.length === 0).map((l) => l.lang)
  return (
    <section className="sheet-part in-pink beside">
      <div>
      <h2>Does every word survive the acting?</h2>
      <p className="big">Every word came back in {ELEVEN.latest.right} of {ELEVEN.latest.total} performed clips, and in {ELEVEN.flat.right} of {ELEVEN.flat.total} plain ones.</p>
      {AGAIN && <p>In {AGAIN.latest.right - ELEVEN.latest.right} of the {ELEVEN.latest.total - ELEVEN.latest.right} others no word was lost. The listener had only spelt one another way. The check knows those spellings now, but the first count stays.</p>}
      <p>Three short lines in eleven languages, first take, no second try. Another model writes down what it hears. A word that is lost in the plain clip too was probably lost by the listener, or by our spelling.</p>
      {ACTED && <p>And do they sound different? By the sound alone, a simple rule named the feeling in {ACTED.all.right} of the {ACTED.all.total}, where luck gets {ACTED.all.total / FACES.length}. <a href="/voices#rulers">See it on four rulers</a>.</p>}
      </div>
      <div className={`lost-words${all ? ' all' : ''}`}>
        <ul>
          {LOST.filter((l) => l.at.length > 0).map((l) => (
            <li key={l.lang}><b>{l.lang}</b> {l.at.map((c) => <span key={c.how ?? 'plain'}>{c.how ? <FaceIcon face={c.how} /> : null}{c.how ? faceWord(c.how) : 'plain voice'}, {c.of.right} of {c.of.total}</span>)}</li>
          ))}
        </ul>
        <p>All the others came back whole{whole.length > 0 && <>, and in {whole.join(', ').replace(/, ([^,]*)$/, ' and $1')} nothing was lost at all</>}.</p>
        {!all && <button type="button" className="quiet" onClick={() => setAll(true)}>Show every clip</button>}
      </div>
      <div className="wide-table lang-table">
        <table className="instead by-lang">
          <caption>Three lines, three boxes. A full box: every word came back.</caption>
          <thead><tr><th scope="col">Language</th>{FACES.map((f) => <FaceHead face={f} key={f} />)}<th scope="col">plain voice</th></tr></thead>
          <tbody>
            {ELEVEN.byLang.map((l) => (
              <tr key={l.lang}>
                <th scope="row">{LANGUAGES[l.lang].english}</th>
                {[...FACES.map((f) => l.byFace[f]), l.flat].map((of, i) => <td key={i}><Cells n={of.right} of={of.total} /><span className="unseen">{of.right} of {of.total}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
