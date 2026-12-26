import { useState, type ReactNode } from 'react'
import { DRAWINGS } from '../../shared/drawings.ts'
import { ASK, FIT, GUARD, LISTENING, SILENT, WORDS } from '../../shared/evidence.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { READERS, type Reader } from '../../shared/lines.ts'
import { HOW_MANY, PRODUCTS } from '../../shared/products.ts'
import { NANA } from '../../shared/nana.ts'
import { LANGS, type Drawing } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { keepComic, type Mine } from '../keep.ts'
import { Crayon } from '../stage/Crayon.tsx'
import { Performer } from '../stage/Performer.tsx'
import { HALF } from '../try/half.ts'
import { Alert } from '../ui/Alert.tsx'
import { Command } from '../builders/Command.tsx'
import { Rays, Sun } from '../print/Label.tsx'
import { Drawer } from '../site/Drawer.tsx'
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
            <Step n={1} title="Guess a feeling" art={<Figure of={DRAWINGS.king} />}>
              <p>Tap the king, listen, and pick the face you hear. Three boxes, then one from her grandfather.</p>
              <a className="button" href="/?try">Meet the king</a>
            </Step>
            <Both />
            <Step n={3} title="Make your own" art={<div className="scrawl"><Crayon picture={HALF} wait={400} /></div>}>
              <p>Draw anything and touch who is talking. Say a line, or type <b>mera aam kahan hai</b> and see it turn into Hindi letters. Then pick a face.</p>
              <p>From here, each finished box also has a "Behind the curtain" list with every call to Sarvam it took.</p>
              <a className="button" href="/make?curtain">Draw box one</a>
            </Step>
          </ol>
        </section>

        <section className="try-part" aria-labelledby="models">
          <h2 id="models">{HOW_MANY} Sarvam models, one job each</h2>
          <ul className="crew">
            {PRODUCTS.map((p) => (
              <li key={p.id}><b>{p.product}</b><span>{p.who}</span><code><i>worker/</i>{p.file.replace('worker/', '')}:{p.line}</code></li>
            ))}
          </ul>
          <p>Each works under a helper's name, and you meet those names behind the curtain. <a href="/builders#calls">See which one works when</a>, or <a href="/how">try four of them</a>.</p>
        </section>

        <section className="try-part decides" aria-labelledby="decides">
          <div>
            <h2 id="decides">What the models do not decide</h2>
            <p className="lead">Plain code does. Open one to see how.</p>
          </div>
          <div className="drawers">
            <Drawer group="decides" q="If a clip plays">Code compares the performance with her line, word by word. A lost, added or changed word means one more take. If it is still off, the box says which word.</Drawer>
            <Drawer group="decides" q="If a heard line is used">Two hearings have to agree on every word. If they do not, the page marks the words, and a grown-up says yes to what it heard, types the line, or lets her own recording play.</Drawer>
            <Drawer group="decides" q="If a translation is used">Both of the guard's answers have to pass a fixed mark. Otherwise he hears her own language, with a label.</Drawer>
            <Drawer group="decides" q="Who sees a face">In a family's comic and in the counted ear game, the server keeps it until the guess is in, so looking at the page's source does not help. The sample story on the first page is not counted and holds its own answers.</Drawer>
            <Drawer group="decides" q="When a comic is deleted">After 1, 7 or 30 days, by an alarm set when the link is made. Or at once, by the person who made it.</Drawer>
          </div>
        </section>

        <section className="try-part not" aria-labelledby="not">
          <div>
            <h2 id="not">What it does not do</h2>
            <ul className="crosses">
              <li><Cross n={0} />Write a story, correct a word or give a child a score.</li>
              <li><Cross n={1} />Copy anybody's voice. Recordings of people never go to a voice model.</li>
              <li><Cross n={2} />Listen to a small child without a parent's signed consent. We have not tested it with the speech of five-year-olds.</li>
              <li><Cross n={3} />Pretend that a page was checked. {CHECKED === 0 ? 'No' : CHECKED} native {CHECKED === 1 ? 'speaker has' : 'speakers have'} read the translated pages so far, and each page says so.</li>
            </ul>
          </div>
          <Count />
        </section>
      </main>
      <SiteFoot />
    </div>
  )
}

const CHECKED = LANGS.filter((l) => LANGUAGES[l].checkedOn).length

const Figure = ({ of }: { of: Drawing }) => <div className="figure"><Sun /><Performer drawing={of} face={null} playing={null} /></div>

/** Two strokes of red wax. No two are alike. */
const CROSSES = ['M7 8q14 12 27 25M34 6q-12 13-28 29', 'M6 10q12 9 28 22M31 5q-9 16-24 30', 'M9 5q9 14 24 29M35 9q-14 10-29 25', 'M5 7q15 11 30 24M32 8q-13 12-24 27']
const Cross = ({ n }: { n: number }) => <svg viewBox="0 0 40 40" className="cross" aria-hidden="true"><path pathLength={1} d={CROSSES[n]} /></svg>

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
    <Step n={2} title="Be the grandfather" art={made ? <Qr url={url} label="His link as a code" /> : <Figure of={NANA} />}>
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
    ['whether adults hear the feeling', LISTENING.ran],
    ['words lost in the sample clips', WORDS.ran],
    ['recordings with no speech', SILENT.ran],
    ['spoiled translations', GUARD.ran],
    ['lines unfit for a child', FIT.ran],
    ['questions that would tell the story', ASK.ran],
  ] as const
  const ran = runs.filter(([, on]) => on)
  return (
    <div className="count">
      <h2>Count the figures yourself</h2>
      <p>Each figure on this site is counted from saved rows in <code>docs/evidence</code>. This needs no key and makes no call:</p>
      <Command>{'npm install\nnpm run evidence'}</Command>
      <p>{ran.length === 0
        ? 'None of the six tests has run on the real voice yet, so the site shows no figure for them.'
        : `Run so far: ${ran.map(([name, on]) => `${name} (${on})`).join(', ')}.`} <a href="/results">See the results</a>.</p>
    </div>
  )
}
