import { useState, type ReactNode } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { ASK, FIT, GUARD, LISTENING, SILENT, WORDS } from '../../shared/evidence.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { HOME, IN_ENGLISH_LETTERS, READERS, type Reader } from '../../shared/lines.ts'
import { HOW_MANY } from '../../shared/products.ts'
import { NANA } from '../../shared/nana.ts'
import { FACES, LANGS, type Drawing, type Point } from '../../shared/types.ts'
import { api, ApiFail } from '../api.ts'
import { Envelope } from '../comic/Envelope.tsx'
import { beatsIn, clip } from '../clips.ts'
import { keepComic, type Mine } from '../keep.ts'
import type { Playing } from '../sound.ts'
import { Crayon } from '../stage/Crayon.tsx'
import { Performer } from '../stage/Performer.tsx'
import { Crew } from '../try/Crew.tsx'
import { DoneSteps } from '../try/DoneSteps.tsx'
import { EARS, GONE, HUSHED, SHUT, TWO } from '../try/lids.tsx'
import { HALF } from '../try/half.ts'
import { Signs } from '../try/Signs.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Command } from '../builders/Command.tsx'
import { Drawer } from '../site/Drawer.tsx'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { FaceIcon } from '../ui/faces.tsx'
import { Icon } from '../ui/icons.tsx'
import { onlyHere, Qr } from '../ui/Qr.tsx'
import { SpokenLine } from '../ui/SpokenLine.tsx'
import { usePlayer } from '../usePlayer.ts'
import '../builders/builders.css'
import '../try/try.css'

export function Try() {
  const { playing, play, stop } = usePlayer()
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
            <Step n={1} title="Guess a feeling" art={<><Stands who={DRAWINGS.king} mouth={MOUTHS.king} playing={playing} /><div className="step-faces" aria-hidden="true">{FACES.map((f) => <FaceIcon key={f} face={f} />)}</div></>}>
              <button type="button" className="step-line acts print" onClick={() => (playing ? stop() : void play(clip('h1')).catch(() => {}))}>
                <span className="unseen">Hear the king: </span>
                <SpokenLine line={KING.line} lang="hi-IN" beats={beatsIn('h1')} playing={playing} />
                <Icon name={playing ? 'stop' : 'voice'} />
              </button>
              <p>Listen, and pick the face you hear. Three boxes, then one from her grandfather.</p>
              <a className="button" href="/?try">Meet the king</a>
            </Step>
            <Both />
            <Step n={3} title="Make your own" art={<div className="scrawl"><Crayon picture={HALF} wait={400} /></div>}>
              <p>Draw anything and touch who is talking. Say a line, or type <b>{IN_ENGLISH_LETTERS[0]}</b> and see it turn into Hindi letters. Then pick a face.</p>
              <p>From here, each finished box also has a "Behind the curtain" list with every call to Sarvam it took.</p>
              <a className="button" href="/make?curtain">Draw box one</a>
            </Step>
          </ol>
        </section>

        <section className="try-part models" aria-labelledby="models">
          <h2 id="models">{HOW_MANY} Sarvam models and services, six helpers</h2>
          <Crew />
          <p>You meet the same six behind the curtain. <a href="/builders#calls">See which one works when</a>, or <a href="/how#helpers">meet them one by one</a>.</p>
        </section>

        <section className="try-part decides" aria-labelledby="decides">
          <div>
            <h2 id="decides">What the models do not decide</h2>
            <p className="lead">Plain code does. Open one to see how.</p>
          </div>
          <div className="drawers">
            <Drawer group="decides" lid={HUSHED} q="If a clip plays">Code compares the performance with her line, word by word. A lost, added or changed word means one more take. If it is still off, the box says which word.</Drawer>
            <Drawer group="decides" lid={EARS} q="If a heard line is used">Two hearings have to agree on every word. If not, the page marks the words, and a grown-up says yes, types the line, or lets her own recording play.</Drawer>
            <Drawer group="decides" lid={TWO} q="If a translation is used">The guard's doubt has to stay under a fixed mark. Otherwise he hears her own language, with a label.</Drawer>
            <Drawer group="decides" lid={SHUT} q="Who sees a face">The server keeps it until the guess is in, so the page's source does not have it. Only the sample story, which is not counted, holds its own answers.</Drawer>
            <Drawer group="decides" lid={GONE} q="When a comic is deleted">After 1, 7 or 30 days, by an alarm set when the link is made. Or at once, by the person who made it.</Drawer>
          </div>
        </section>

        <section className="try-part not" aria-labelledby="not">
          <div>
            <h2 id="not">What it does not do</h2>
            <Signs boards={[
              'Write a story, correct a word or give a child a score.',
              "Copy anybody's voice. Recordings of people never go to a voice model.",
              "Listen to a small child without a parent's signed consent. We have not tested it with the speech of five-year-olds.",
              `Pretend that a page was checked. ${CHECKED === 0 ? 'No' : CHECKED} native ${CHECKED === 1 ? 'speaker has' : 'speakers have'} read the translated pages so far, and each page says so.`,
            ]} />
          </div>
          <Count />
        </section>
      </main>
      <SiteFoot short asks={<Asks who="king" name="The king" ground="var(--pink-pale)" beside={() => <DoneSteps />}>{(p) => <Performer printed drawing={DRAWINGS.king} mouth={MOUTHS.king} face={null} playing={p} />}</Asks>} />
    </div>
  )
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const CHECKED = LANGS.filter((l) => LANGUAGES[l].checkedOn).length

const Stands = ({ who, mouth, playing = null }: { who: Drawing; mouth?: Point; playing?: Playing | null }) => <div className="step-who"><Performer printed drawing={who} mouth={mouth} face={null} playing={playing} /></div>
const KING = HOME[0]!
const LETTER = [{ n: 1, drawing: DRAWINGS.king, mouth: MOUTHS.king }]

function Step({ n, title, art, children }: { n: number; title: string; art: ReactNode; children: ReactNode }) {
  return (
    <li id={`step-${n}`}>
      <div className="step-art"><b className="num" aria-hidden="true">{n}</b>{art}</div>
      <div className="step-words" data-keep>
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
    <Step n={2} title="Be the grandfather" art={made ? <Qr url={url} label="His link as a code" /> : <><Stands who={NANA} /><div className="his-phone" aria-hidden="true"><Envelope boxes={LETTER} names={{ from: 'Mithi', to: 'Thatha' }} /></div></>}>
      {made ? (
        <div className="stack" role="status">
          <p>{onlyHere(url) ? 'Open his page here.' : 'Scan the code with a phone, or open his page here.'} Guess her three faces and draw box four. Then look at her page: your box has arrived, and she has to guess.</p>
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
          <button type="button" className="button" aria-disabled={busy} onClick={() => !busy && void make()}>{busy ? 'Working…' : 'Make the copy'} {!busy && <Icon name="next" />}</button>
          {say && <Alert>{say}</Alert>}
        </>
      )}
    </Step>
  )
}

function Count() {
  const ran = [WORDS, SILENT, GUARD, FIT, ASK, LISTENING].map((test) => test.ran).filter((on) => on !== null).sort()
  return (
    <div className="count">
      <h2>Count the figures yourself</h2>
      <p>Each figure on this site is counted from saved rows in <code>docs/evidence</code>. This needs no key and makes no call:</p>
      <Command>{'npm install\nnpm run evidence'}</Command>
      <p>{ran.length === 0
        ? 'No test has run on the real voice yet, so the site shows no figure.'
        : `The last test ran on ${DAY.format(new Date(ran.at(-1)!))}.${LISTENING.ran ? '' : ' Listening by adults is still to come.'}`} <a href="/results">See the results</a>.</p>
    </div>
  )
}
