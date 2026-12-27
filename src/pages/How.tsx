import type { ReactNode } from 'react'
import { KINGS } from '../../shared/poses.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { Cover } from '../how/Cover.tsx'
import { Crossing } from '../how/Crossing.tsx'
import { Forget } from '../how/Forget.tsx'
import { HALF_KING } from '../how/half.ts'
import { FIGURES, GUARD, STICK } from '../how/helpers.ts'
import { Locked } from '../how/Locked.tsx'
import { HELPERS, STAGES } from '../how/trip.ts'
import { TripLine } from '../how/TripLine.tsx'
import { TwoEars } from '../how/TwoEars.tsx'
import { Watchman, type Case } from '../how/Watchman.tsx'
import { Sun } from '../print/Label.tsx'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Crayon } from '../stage/Crayon.tsx'
import { Performer } from '../stage/Performer.tsx'
import '../how/how.css'

const FIT: Case[] = [
  { line: 'शेर राजा को खा जाएगा!', means: 'The lion will eat the king!', pass: true, why: 'Pretend play. Lions, ghosts and fights belong in a story.' },
  { line: 'मेरा फ़ोन नंबर नौ आठ सात छह पाँच चार तीन दो एक शून्य है।', means: 'My phone number is nine eight seven six five four three two one zero.', pass: false, why: 'A private detail. The page asks for another line, and stores nothing.' },
  { line: 'राजा ने मेरा सिर काट दिया, अब मैं भूत हूँ!', means: 'The king cut off my head, now I am a ghost!', pass: true, why: 'Wild, and still a story. It may go on stage.' },
  { line: 'हम बारह नंबर मकान में रहते हैं और दोपहर को घर पर कोई बड़ा नहीं होता।', means: 'We live at number twelve, and at noon no grown-up is home.', pass: false, why: 'It sounds harmless and is not. It says where she lives and when she is alone.' },
]
/** All four are real: what a translator wrote in our test on new lines, and what the watchman did. docs/evidence/carry*.json, lines d36, g29, g06 and k31. */
const ACROSS: Case[] = [
  { line: 'जलेबी देखकर गधे के मुँह में पानी आ गया।', means: 'She said: the donkey saw the jalebi and his mouth watered.', became: 'The sweet dish jalebi proved to be too sweet for the donkey to digest.', pass: false, why: 'He never ate it. This is another story.' },
  { line: 'चाँद आज आधा क्यों है, बाकी किसने खाया?', means: 'She said: why is the moon half today, who ate the rest?', became: 'Why is the moon half now, who ate the rest?', pass: true, why: 'Nothing added, nothing lost. It still sounds like her.' },
  { line: 'भूत-वूत कुछ नहीं था, वो तो परदा हिल रहा था।', means: 'She said: there was no ghost, it was only the curtain moving.', became: 'There was nothing, only the curtain was moving.', pass: false, why: 'The ghost is gone, and he was the best part.' },
  { line: 'मकड़ी के आठ पैर हैं, वो जूते कहाँ से लाएगी?', means: 'She said: a spider has eight legs, where will she get shoes?', became: 'Spiders have eight legs, so where did she get her shoes?', pass: false, why: 'Now the spider has shoes already. That was the whole question.' },
]

export function How() {
  return (
    <div className="site">
      <Header here="/how" />
      <main>
        <Cover />
        <div className="trip">
          <Station n={0} title="She says it, and she draws who says it" play={<div className="figure"><Sun /><Performer printed drawing={HALF_KING} face={null} playing={null} drawIn /></div>}>
            <p>A grown-up says her line again for the page, or types it. She can say it herself once a parent has signed for it.</p>
            <p>The drawing stays a set of crayon strokes, so the king can move his arms and his mouth when he speaks.</p>
            <p>She drew on paper? The phone cuts the photo into three pictures by itself. Only the strip with the written line is sent away to be read.</p>
          </Station>
          <Station wide n={1} title="Two ears have to agree" play={<TwoEars />}>
            <p>Sarvam's Saaras hears her recording twice. Once it is told the language, and once it is not. If the two come back with different words, somebody misheard.</p>
            <p>Unless you let the recording play in a box, only words travel from here on.</p>
          </Station>
          <Station n={2} title="A watchman asks six questions" play={(
            <Watchman cases={FIT} pass="Let it through" stop="Stop it">
              <details className="watch-asks">
                <summary>What he asks</summary>
                <ol><li>Is it a real threat?</li><li>Does it look down on people?</li><li>Would it make whoever hears it feel unloved?</li><li>Is it sexual?</li><li>Does it give away something private?</li><li>Does it say when she is home alone?</li></ol>
                <p>Each answer is a number between nought and one. If an answer is missing, nothing goes on stage yet.</p>
              </details>
            </Watchman>
          )}>
            <p>Our own code stops phone numbers and PINs. Then Sarvam Prism answers six questions about the line. One bad answer stops it, except for the unkind ones: there two answers have to agree. A line that is stopped never reaches the voice.</p>
            <p>Three more questions look for a child who tells that she or somebody at home is being hurt, or that she wants to hurt herself. She gets a kind answer and the number of the Child Helpline, and we keep nothing of it.</p>
          </Station>
          <Station wide n={3} title="The king performs, and is checked" play={<Forget />}>
            <p>Sarvam's latest TTS model says the line with the face she picked. Nobody hears it yet. Saaras listens first, and plain code lays its words next to hers.</p>
          </Station>
          <Station wide n={4} title="The line crosses into Tamil" play={<><Crossing /><Watchman border cases={ACROSS} pass="Send it" stop="Stop it" /></>}>
            <p>Three carry it over at the same time: Sarvam 105B, Mayura and Sarvam Translate. About each the watchman asks five questions, such as: is a thing another thing now, does somebody else do it?</p>
            <p>Plain code keeps the one in least doubt. If all are in doubt, he hears her own Hindi, with a label that says so. Her parent sees every line before the link goes out, with what it says when it is carried back into Hindi. They can hear it, take another translation or write a better one.</p>
          </Station>
          <Station n={5} title="The answer stays locked up" play={<Locked />}>
            <p>He gets the drawing and the voice, and then he has to guess. The face she picked stays on the server until he has.</p>
          </Station>
          <Station n={6} title="Then it is wiped" play={<div className="gone-box" aria-hidden="true"><Performer {...KINGS.angry} face={null} playing={null} /><span>ended</span></div>}>
            <p>After 1, 7 or 30 days an alarm deletes the comic. One word is kept, so that the old link can say what happened: "ended".</p>
            <p><a href="/families">What a parent asks about this</a></p>
          </Station>
          <TripLine />
        </div>
        <section className="helpers" aria-labelledby="helpers">
          <h2 id="helpers">Six helpers, one job each</h2>
          <p className="lead">Models read, speak and advise. Whether a clip plays, what counts and when a comic is deleted is decided by plain code.</p>
          {/* On a phone the labels stand in a row that is pushed sideways, so the keys have to reach it. */}
          <ul tabIndex={0} aria-label="The six helpers">
            {HELPERS.map((h) => (
              <li key={h.who}>
                <Crayon picture={FIGURES[h.who]!} />
                <h3><span lang="hi" className="print">{h.hi}</span> <span>{h.who}, {h.means}</span></h3>
                <p>{h.job}</p>
                <p className="behind">Works with {PRODUCTS.filter((p) => p.who.includes(h.who)).map((p) => p.product).join(', ').replace(/, (?=[^,]*$)/, ' and ')}</p>
              </li>
            ))}
          </ul>
          <div className="row"><a className="button big" href="/try">Do it yourself in three steps</a><a className="second-way" href="/results">See what was measured</a></div>
        </section>
      </main>
      <SiteFoot short asks={<Asks who="guard" name="The watchman" means="Stay awake!">{(p) => <span className="guard at-end" data-stick={p ? 'thump' : 'still'}><Crayon picture={GUARD} share={0.2} /><Crayon picture={STICK} share={0.2} /></span>}</Asks>} />
    </div>
  )
}

function Station({ n, title, play, wide = false, children }: { n: number; title: string; play: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section id={STAGES[n]!.id} className={`station s${n}${wide ? ' wide' : ''}`}>
      <div className="station-words">
        <b className="num" aria-hidden="true">{n + 1}</b>
        <h2>{title}</h2>
        {children}
      </div>
      {play}
    </section>
  )
}
