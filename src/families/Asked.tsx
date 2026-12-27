import type { ReactNode } from 'react'
import { DRAWINGS, MOUTHS } from '../../shared/drawings.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { MITHI, MITHI_MOUTH } from '../../shared/mithi.ts'
import { NANA, NANA_MOUTH } from '../../shared/nana.ts'
import { LANGS, type Drawing, type Point } from '../../shared/types.ts'
import { Performer } from '../stage/Performer.tsx'
import { Icon } from '../ui/icons.tsx'
import './asked.css'

const EVERY = LANGS.map((l) => LANGUAGES[l].english).join(', ').replace(/, (?=[^,]*$)/, ' and ')
const READ = LANGS.every((l) => LANGUAGES[l].checkedOn || l === 'en-IN')

type Box = { name: string; ink: string; drawing: Drawing; mouth: Point; asks: [question: string, answer: ReactNode][] }
const BOXES: Box[] = [
  {
    name: 'About her', ink: 'king', drawing: MITHI, mouth: MITHI_MOUTH,
    asks: [
      ['Does she have to read?', 'No. She draws, she talks and she taps a face. The page can read itself out. A grown-up picks the language and sends the link.'],
      ['Can she speak into the phone herself?', "Say her line for her, just as she said it. That is the normal way. A child's own voice needs a code, and we give it to a family after a parent has signed a consent form. We have not tested the page with the speech of five-year-olds yet."],
      ['What if she says something she should not send?', 'Each line is checked before anybody hears it. Pretend fights and ghosts are fine. An address, a phone number or a real threat is not, and the page asks for another line. We keep no record of it.'],
      ['And if she tells it that somebody hurts her?', 'Then the page performs nothing. It asks her to tell a grown-up she trusts, and shows the number of the Child Helpline in India, 1098. We keep no record of it and pass it on to nobody, so the one she tells has to be a person. It noticed most such lines in our test, not all.'],
    ],
  },
  {
    name: 'The voices', ink: 'cat', drawing: DRAWINGS.cat, mouth: MOUTHS.cat,
    asks: [
      ['Can I hear her real voice in the comic?', 'If you allow it, a box plays the recording just as it is, and the page says that it is a real one. A recording of a person is never given to a model that makes speech, so no model can copy her voice. The recording itself stays in the comic until the comic is deleted. Before it goes on a link it is heard once more, and it has to say what the words under it say.'],
      ['And if the AI voice gets a word wrong?', 'Another model listens to each take, and code compares it with her line. If a word is off, the voice tries again. If it is off again, the box tells you which word. You can also let the real recording play.'],
      ['Which languages?', `${EVERY}. She can use one and he can use another. ${READ ? 'Native speakers have read all the pages.' : 'Machines helped with the pages in Indian languages. A page that no native speaker has read says so at its foot.'}`],
    ],
  },
  {
    name: 'Him and the link', ink: 'elephant', drawing: NANA, mouth: NANA_MOUTH,
    asks: [
      ['He cannot read either. Can he use it?', 'Yes. His page comes in his language, with a button that reads it out. He taps a picture to hear it and a face to guess.'],
      ['What if the link ends up with somebody else?', 'Then they can open it, like a letter. Delete the comic from the phone that made it, and the link is dead at once. If that phone is lost, the comic still ends on its day.'],
      ['What does it cost?', "Nothing. There is a limit for each day, so that one visitor does not use up everybody's share. The sample story plays even then."],
      ['Does it work without internet?', 'The sample story and the drawing board do, once you have opened the page. The voices and the link need the internet.'],
    ],
  },
]
const ASKED = BOXES.reduce((n, b) => n + b.asks.length, 0)
const COUNT = ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen']

/** Side by side the open box needs the room of the others, so only one is open. */
const SIDE_BY_SIDE = () => matchMedia('(min-width: 901px)').matches

/** Three closed boxes with somebody on the lid. The lid slides up, and the answers lie inside. */
export const Asked = () => (
  <section className="asked" aria-labelledby="asked">
    <div className="asked-top">
      <h2 id="asked">What a parent asks</h2>
      <p className="lead">{COUNT[ASKED] ?? ASKED} questions in three boxes. Push up a lid.</p>
    </div>
    <div className="asked-boxes">
      {BOXES.map((b) => (
        <details key={b.name} {...(SIDE_BY_SIDE() ? { name: 'asked' } : {})}>
          <summary data-ink={b.ink}>
            <span className="figure"><Performer printed drawing={b.drawing} mouth={b.mouth} face={null} playing={null} drawIn /></span>
            <h3>{b.name}</h3>
            <span className="thumb"><Icon name="next" /></span>
          </summary>
          <dl>{b.asks.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
        </details>
      ))}
    </div>
  </section>
)
