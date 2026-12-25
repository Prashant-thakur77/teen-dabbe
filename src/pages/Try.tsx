import { useState, type ReactNode } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { ASK, FIT, GUARD, LISTENING, SILENT, WORDS } from '../../shared/evidence.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { READERS, type Reader } from '../../shared/lines.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { LANGS } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { keepComic, type Mine } from '../keep.ts'
import { Performer } from '../stage/Performer.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Command } from '../builders/Command.tsx'
import { Rays, Sun } from '../print/Label.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Icon } from '../ui/icons.tsx'
import { Qr } from '../ui/Qr.tsx'
import '../builders/builders.css'
import '../try/try.css'

export function Try() {
  return (
    <div className="site">
      <Header here="/try" />
      <main>
        <section className="try-open">
          <div className="try-words">
            <h1>Three steps, and you have seen all of it</h1>
            <p className="lead">No login and nothing to install. Turn the sound on.</p>
          </div>
          <ol className="steps">
            <Step n={1} title="Guess a feeling" art={<Figure of="king" />}>
              <p>Tap the king, listen, and pick the face you hear. Three boxes, then one from her grandfather.</p>
              <a className="button" href="/?try">Meet the king</a>
            </Step>
            <Both />
            <Step n={3} title="Make your own" art={<svg viewBox="0 0 1000 1000" aria-hidden="true" className="scrawl"><path d="M180 640q90-330 210-90t200-30 110 60 130-120" /></svg>}>
              <p>Draw anything and touch who is talking. Say a line, or type <b>mera aam kahan hai</b> and see it turn into Hindi letters. Then pick a face.</p>
              <p>From here, each finished box also has a "Behind the curtain" list with every call to Sarvam it took. Families find it in the grown-up's part.</p>
              <a className="button" href="/make?curtain">Draw box one</a>
            </Step>
          </ol>
        </section>

        <section className="try-part">
          <h2>What each Sarvam model does here</h2>
          <p>The names in bold are the ones you meet behind the curtain. A test fails when a line number here is out of date.</p>
          <dl className="crew">
            {PRODUCTS.map((p) => (
              <div key={p.id}>
                <dt>{p.product}</dt>
                <dd><b>{p.who}.</b> {p.job} <code>{p.file}:{p.line}</code></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="try-part decides">
          <h2>What the models do not decide</h2>
          <dl className="crew">
            <div><dt>If a clip plays</dt><dd>Code compares the performance with her line, word by word. A lost, added or changed word means one more take. If it is still off, the box says which word.</dd></div>
            <div><dt>If a heard line is used</dt><dd>Two hearings have to agree on every word. If they do not, the page marks the words, and a grown-up says yes to what it heard, types the line, or lets her own recording play.</dd></div>
            <div><dt>If a translation is used</dt><dd>Both of the guard's answers have to pass a fixed mark. Otherwise he hears her own language, with a label.</dd></div>
            <div><dt>Who sees a face</dt><dd>In a family's comic and in the counted ear game, the server keeps it until the guess is in, so looking at the page's source does not help. The sample story on the first page is not counted and holds its own answers.</dd></div>
            <div><dt>When a comic is deleted</dt><dd>After 1, 7 or 30 days, by an alarm set when the link is made. Or at once, by the person who made it.</dd></div>
          </dl>
        </section>

        <Count />

        <section className="try-part not">
          <h2>What it does not do</h2>
          <ul className="plain-list">
            <li>It writes no story, corrects no words and gives a child no score.</li>
            <li>It copies nobody's voice. Recordings of people are never sent to a voice model.</li>
            <li>It has not been tested with the speech of five-year-olds. Until then a child's microphone needs a code that a parent gets after signing a consent form.</li>
            <li>{LANGS.length} languages can be picked. {LANGS.filter((l) => LANGUAGES[l].checkedOn).length || 'None'} of the translated pages {LANGS.filter((l) => LANGUAGES[l].checkedOn).length === 1 ? 'has' : 'have'} been read by a native speaker so far, and each page says so.</li>
          </ul>
        </section>
      </main>
      <SiteFoot />
    </div>
  )
}

const Figure = ({ of }: { of: 'king' | 'cat' | 'elephant' }) => <div className="figure"><Sun /><Performer drawing={DRAWINGS[of]} mouth={MOUTHS[of]} face={null} playing={null} /></div>

function Step({ n, title, art, children }: { n: number; title: string; art: ReactNode; children: ReactNode }) {
  return (
    <li id={`step-${n}`}>
      <div className="step-art"><Rays /><b className="num" aria-hidden="true">{n}</b>{art}</div>
      <div className="step-words">
        <h2><span className="unseen">Step {n}. </span>{title}</h2>
        {children}
      </div>
    </li>
  )
}

/** Makes the sample story into a real private comic, so one person can sit on both sides. */
function Both() {
  const [to, setTo] = useState<Reader>('en-IN')
  const [made, setMade] = useState<Mine | null>(null)
  const [busy, setBusy] = useState(false)
  const [say, setSay] = useState('')
  const make = async () => {
    setBusy(true)
    setSay('')
    try {
      const comic = await api.sampleComic(to)
      keepComic(comic)
      setMade(comic)
    } catch (e) {
      setSay(e instanceof ApiFail ? e.message : 'Something broke on our side. Try again.')
    } finally {
      setBusy(false)
    }
  }
  const url = made ? `${location.origin}/c/${made.id}` : ''
  return (
    <Step n={2} title="Be the grandfather" art={made ? <Qr url={url} label="His link as a code" /> : <Figure of="cat" />}>
      {made ? (
        <div className="stack" role="status">
          <p>Scan the code with a phone, or open his page here. Guess her three faces and draw box four. Then look at her page: your box has arrived, and she has to guess.</p>
          <div className="row">
            <a className="button" target="_blank" rel="noreferrer" href={`${url}?as=guest`}>His page</a>
            <a className="quiet" target="_blank" rel="noreferrer" href={url}>Her page</a>
          </div>
          <p className="hint">This comic is yours alone and deletes itself tomorrow.</p>
        </div>
      ) : (
        <>
          <p>Get a private copy of the sample comic. Open the link he would get, guess, and draw the last box.</p>
          <label className="field">
            <span>He hears it in</span>
            <select value={to} onChange={(e) => setTo(e.target.value as Reader)}>
              {READERS.map((l) => <option key={l} value={l}>{l === 'en-IN' ? 'English' : `${LANGUAGES[l].own} (${LANGUAGES[l].english})`}</option>)}
            </select>
          </label>
          <button type="button" className="button" disabled={busy} onClick={() => void make()}>{busy ? 'Working…' : 'Make the copy'} {!busy && <Icon name="next" />}</button>
          {say && <Alert>{say}</Alert>}
        </>
      )}
    </Step>
  )
}

function Count() {
  const runs = [
    ['Can adults hear the feeling?', LISTENING.ran],
    ['Words lost, added or changed in the sample clips', WORDS.ran],
    ['Recordings with no speech', SILENT.ran],
    ['Spoiled translations', GUARD.ran],
    ['Lines that do not suit a child', FIT.ran],
    ['Questions that would tell the story', ASK.ran],
  ] as const
  return (
    <section className="try-part count">
      <h2>Count the figures yourself</h2>
      <p>Each figure on this site is counted from saved rows in <code>docs/evidence</code>. This needs no key and makes no call:</p>
      <Command>{'npm install\nnpm run evidence'}</Command>
      <dl className="runs">
        {runs.map(([name, ran]) => <div key={name}><dt>{name}</dt><dd>{ran ? `Run on ${ran}.` : 'Not run yet.'}</dd></div>)}
      </dl>
      <p><a href="/results">See the results</a> or <a href="/builders">see which model works when</a></p>
    </section>
  )
}
