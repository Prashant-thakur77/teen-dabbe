import { REPO } from '../../shared/repo.ts'
import { Command } from '../builders/Command.tsx'
import { KitScreens } from '../builders/KitScreens.tsx'
import { Plates } from '../builders/Plates.tsx'
import { Wires } from '../builders/Wires.tsx'
import { FIGURES } from '../how/helpers.ts'
import { Crayon } from '../stage/Crayon.tsx'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import '../builders/builders.css'

const THOUGHT = [
  ['Stream the voice, so that it starts sooner.', 'An acted line can lose a word. We wait for the whole clip, have Saaras listen to it, and only then let anybody hear it. The figure clears its throat meanwhile.'],
  ['The voice will tell us when each word is spoken.', <>Its reply has no word times. The listening call has them, with <code>timestamp_granularity</code>. So one call checks the words and also lights them up.</>],
  ['Saaras will tell us how sure it is of a word.', 'It says how sure it is of the language, not of each word. So it hears a line twice, once told the language and once not, and code compares the two.'],
  ['Ask Prism once: is this translation faithful?', 'That mixes two mistakes. Now one call carries two questions, "does it add" and "does it lose", and each has its own mark that was fixed on examples.'],
  ['One key, one way to say no.', <>A bad key gets 403 at most addresses and 401 at Document AI. The language is <code>language_code</code> everywhere and <code>language</code> there.</>],
  ['Deleted here is deleted everywhere.', 'How long Sarvam keeps what you send is a setting of your workspace. Until its owner picks a time, nothing is deleted there. Pick one before the first child speaks.'],
] as const

const READ = [
  ['worker/sarvam.ts', 'The only file that calls Sarvam. The same code runs live, from saved replies and in the tests.'],
  ['shared/words.ts', 'Compares what was said with what was meant, word by word, in eleven languages.'],
  ['worker/comic-room.ts', 'One private comic. It hides the faces, deletes itself, and remembers only that it ended.'],
  ['shared/motion.ts', 'Turns the loudness of a voice into the way a crayon figure moves.'],
  ['docs/EVAL.md', 'How each figure is measured, written down before the first run.'],
] as const

/** The ear, without the ground it stands on elsewhere. */
const EAR = { ...FIGURES.Kaan!, ground: 'transparent', floor: ['transparent', 720] as [string, number] }

export function Builders() {
  return (
    <div className="site">
      <Header here="/builders" />
      <main>
        <section className="builders-open">
          <div className="builders-words">
            <h1>Take it apart</h1>
            <p className="lead">All of it runs on your own computer, without a key and without an account. The licence is MIT.</p>
            <Command>{'npm install\nnpm run demo'}</Command>
            <a className="button big" href={REPO}>Open the code</a>
          </div>
          <Plates />
        </section>

        <section className="calls" aria-labelledby="calls">
          <h2 id="calls">Which model works when</h2>
          <Wires />
        </section>

        <section className="kit" aria-labelledby="kit">
          <div className="kit-words">
            <h2 id="kit">Test your own voice lines on people</h2>
            <p className="lead">Your voice was told to sound sad. Does anybody hear sad?</p>
            <p>The kit in <code>kit/</code> plays each line to people who do not know what the voice was told. Half of the clips are a plain reading, so you see what the feeling adds. It works with the voices of any company.</p>
            <Command>{'node kit/run.ts make kit/lines.csv\nnode kit/run.ts serve kit/lines.csv\nnode kit/run.ts report kit/lines.csv --mark 0.6'}</Command>
            <p>The first line makes the clips. The second opens a page for every phone in your Wi-Fi. The third counts, and gives no verdict until each side has 60 guesses.</p>
          </div>
          <KitScreens />
        </section>

        <section className="thought" aria-labelledby="thought">
          <h2 id="thought">Six things we had wrong</h2>
          <dl>
            <div className="heads" aria-hidden="true"><b>We thought</b><b>It is like this</b></div>
            {THOUGHT.map(([was, is]) => <div key={was}><dt>{was}</dt><dd>{is}</dd></div>)}
          </dl>
        </section>

        <section className="read" aria-labelledby="read">
          <h2 id="read">Five files to read first</h2>
          <ol>
            {READ.map(([file, what]) => <li key={file}><div><a href={`${REPO}/blob/main/${file}`}><code>{file}</code></a><p>{what}</p></div></li>)}
          </ol>
          <a className="quiet" href={REPO}>All the code</a>
        </section>
      </main>
      <SiteFoot short asks={<Asks who="ear" name="The ear">{() => <Crayon picture={EAR} share={0.2} />}</Asks>} />
    </div>
  )
}
