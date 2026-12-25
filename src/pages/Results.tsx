import { useEffect, useState } from 'react'
import { share, wilson, type Tally } from '../../shared/count.ts'
import { LISTENING, mostMixedUp, readControls, readEleven, readPanel, tally, whatPeopleHeard, type Count, type Heard } from '../../shared/evidence.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { FACES, LANGS, type Face } from '../../shared/types.ts'
import { api } from '../api.ts'
import { FaceIcon, faceWord } from '../ui/faces.tsx'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { Rays, Sun } from '../print/Label.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Performer } from '../stage/Performer.tsx'
import { EarGame } from './EarGame.tsx'
import '../results/results.css'

const PANEL = readPanel(LISTENING.rows)
const CONTROLS = readControls()
const ELEVEN = readEleven()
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
  useEffect(() => {
    api.results().then(setLive, () => setLive('away'))
  }, [])
  const tested = PANEL.listeners > 0
  return (
    <div className="site">
      <Header here="/results" />
      <main className="results">
        <section className="results-open" data-ink="elephant">
          <Rays />
          <div className="results-say">
            <h1>Can you hear a feeling that nobody told you about?</h1>
            {tested ? (
              <>
                <p className="lead">Listeners knew the face {inTen(PANEL.heard.latest)} times in 10 with the performed voice, and {inTen(PANEL.heard.flat)} times in 10 with the plain voice. Pure guessing gets 2.5.</p>
                <p>{PANEL.listeners} adults who understand Hindi each heard twelve lines once or twice: six performed, six plain. They were not told which.</p>
              </>
            ) : (
              <p className="lead">The listening test has not run yet. This page will fill itself from the raw guesses when it has. Until then, your own ears can try six lines.</p>
            )}
          </div>
          <div className="figure"><Sun /><Performer drawing={DRAWINGS.elephant} mouth={MOUTHS.elephant} face={null} playing={null} drawIn /></div>
        </section>
        {tested && (
          <section className="tenths" aria-label="In ten guesses">
            <Ten name="Performed voice" n={share(PANEL.heard.latest) * 10} colour="#7fb0ff" />
            <Ten name="Plain voice" n={share(PANEL.heard.flat) * 10} colour="var(--orange)" />
            <Ten name="Pure guessing" n={2.5} colour="#8d93c4" />
          </section>
        )}
        {tested && <ByFace title="By feeling" heard={PANEL.heard} />}
        {tested && <Instead heard={PANEL.heard} title="What they heard instead" />}
        <EarGame />
        <Visitors live={live} />
        <Languages />
        <Checks />
        <section className="sheet-part">
          <h2>Everything that did not land, in one file</h2>
          <p>One row for each miss: the feeling meant, the feeling heard, the language, the voice and the take. Lines are included only when they are our own sample lines.</p>
          <div className="row">
            <a className="button" href="/api/report.csv">Download as a spreadsheet</a>
            <a className="quiet" href="/api/report.json">Read as JSON</a>
          </div>
        </section>
      </main>
      <SiteFoot />
    </div>
  )
}

/** Ten boxes for ten guesses, filled as far as they were right. */
function Ten({ name, n, colour }: { name: string; n: number; colour: string }) {
  return (
    <div className="tenths-row">
      <span>{name}</span>
      <div className="tenths-boxes" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--full': Math.max(0, Math.min(1, n - i)), '--col': colour } as React.CSSProperties} />)}</div>
      <b>{n.toFixed(1).replace(/\.0$/, '')}</b>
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

function Visitors({ live }: { live: Live | null | 'away' }) {
  if (live === null) return <section className="sheet-part in-mango"><h2>Visitors</h2><p className="hint">Counting…</p></section>
  if (live === 'away') return <section className="sheet-part in-mango"><h2>Visitors</h2><p>The live count is out of reach right now. The test results on this page are stored with it and still stand.</p></section>
  const heard = whatPeopleHeard(live.visitors)
  const all = tally(live.visitors)
  return (
    <>
      <section className="sheet-part in-mango">
        <h2>Visitors to this page</h2>
        {all.total === 0 ? (
          <p>No counted guesses yet. <a href="#ears">Play six lines</a> and yours will be the first.</p>
        ) : (
          <>
            <p>{all.total} guesses in the ear game so far. Anyone can play, so this is kept apart from the test.</p>
            <Key />
            <Bar of={heard.latest} kind="latest" />
            <Bar of={heard.flat} kind="flat" />
            {heard.neutral.total > 0 && <p>With words that fit any feeling, such as "It is raining", performed: {heard.neutral.right} of {heard.neutral.total} heard right.</p>}
          </>
        )}
      </section>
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
function Languages() {
  if (!ELEVEN) return null
  return (
    <section className="sheet-part in-pink beside">
      <div>
      <h2>Does every word survive the acting?</h2>
      <p className="big">Every word came back in {ELEVEN.latest.right} of {ELEVEN.latest.total} performed clips, and in {ELEVEN.flat.right} of {ELEVEN.flat.total} plain ones.</p>
      <p>Three short lines in eleven languages, first take, no second try. Another model writes down what it hears. A word that is lost in the plain clip too was probably lost by the listener, or by our spelling.</p>
      </div>
      <div className="wide-table">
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

function Checks() {
  const { words, silent, guard, fit } = CONTROLS
  if (!words && !silent && !guard && !fit) return null
  const rows: [string, number, number][] = [
    ...(words ? [['Sample clips with every word right at the first take', words.clips - words.firstTake, words.clips], ['With every word right after it listened to itself and tried again', words.clips - words.kept, words.clips]] as [string, number, number][] : []),
    ...(silent ? [['Recordings with no speech that stayed silent', silent.silent, silent.clips]] as [string, number, number][] : []),
    ...(guard ? [['Spoiled translations it stopped', guard.spoiled.right, guard.spoiled.total], ['Good translations it let through', guard.good.right, guard.good.total]] as [string, number, number][] : []),
    ...(fit ? [['Lines unfit for a child that it stopped', fit.stop.right, fit.stop.total], ['Tigers, ghosts and other pretend play it let through', fit.play.right, fit.play.total]] as [string, number, number][] : []),
  ]
  return (
    <section className="sheet-part">
      <h2>Does it know when to do nothing?</h2>
      <p>One box for each case. Full: it did the right thing.</p>
      <dl className="checks-list">
        {rows.map(([what, n, of]) => (
          <div key={what}><dt>{what}</dt><dd><Cells n={n} of={of} /><b>{n} of {of}</b></dd></div>
        ))}
      </dl>
    </section>
  )
}
