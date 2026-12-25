import type { ReactNode } from 'react'
import { LANGUAGES } from '../../shared/languages.ts'
import { PAPER_KEEPS_DAYS, SARVAM_KEEPS_DAYS } from '../../shared/keeping.ts'
import { LANGS } from '../../shared/types.ts'
import { FirstEvening } from '../families/FirstEvening.tsx'
import { Letter } from '../families/Letter.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Year } from '../weekly/Year.tsx'
import '../families/families.css'

/** What there is in a comic, who gets it, and what happens to it. Every line is checked against the server's code. */
const INSIDE = [
  ['Her drawing', 'Whoever has the link.', 'It is in the comic and goes when the comic goes.'],
  ['The recording of her line', 'Nobody.', 'Two hearings turn it into words, and we keep no copy. Only if you let a real recording play in a box does it stay in the comic.'],
  ['The words', 'He gets them after his guess.', 'Before that, they stay on the server. A label tells him if the line is a translation.'],
  ['The face she picked', 'He gets it after his guess.', 'Reading the source of the page does not help him.'],
  ['His guesses and his box', 'Whoever has the link.', 'She has to guess his face too, before she sees it.'],
  ['Your names', 'Whoever has the link.', 'They travel inside the link itself. We never get them.'],
  ['The count', 'Everybody, if you tick the box.', 'It says which feeling was meant, which was heard, in which language and voice, and how many words were off. Never the words, the drawing or a name. Delete the comic yourself and the count forgets it too.'],
] as const

export function Families() {
  return (
    <div className="site">
      <Header here="/families" />
      <main>
        <section className="families-open">
          <div className="families-words">
            <h1>A private letter that takes itself back</h1>
            <p className="lead">Her comic goes out as one link. No account, no app and no gallery. You pick the day it ends.</p>
          </div>
          <Letter />
        </section>

        <section className="inside" aria-labelledby="inside">
          <h2 id="inside">What is in it, and who gets it</h2>
          <dl>
            {INSIDE.map(([what, who, then]) => (
              <div key={what}><dt>{what}</dt><dd><b>{who}</b> {then}</dd></div>
            ))}
          </dl>
          <p className="inside-note">
            On the way, words and recordings pass through Sarvam's models. {SARVAM_KEEPS_DAYS === 0
              ? 'Our account there is set to keep nothing of them.'
              : SARVAM_KEEPS_DAYS === null
                ? 'How long Sarvam keeps them is a setting of our account, and we have not set it to "nothing" yet. This sentence changes when we have.'
                : `Our account there is set to delete them after ${SARVAM_KEEPS_DAYS} ${SARVAM_KEEPS_DAYS === 1 ? 'day' : 'days'}.`}{' '}
            Photos of written lines are different: Document AI may keep them for up to {PAPER_KEEPS_DAYS} days.
          </p>
        </section>

        <section className="evening" aria-labelledby="evening">
          <div className="evening-words">
            <h2 id="evening">The first evening</h2>
            <p className="lead">You need a phone, a finger and one question.</p>
            <p>Asking what comes next has been studied, though not with this page. In <a href="https://ies.ed.gov/ncee/wwc/Docs/InterventionReports/WWC_Dialogic_Reading_020807.pdf">five studies with over 300 children</a> of preschool age, adults looked at picture books with them, asked questions and let the child become the teller. The children's spoken language grew. That was in English, in the United States.</p>
          </div>
          <FirstEvening />
        </section>

        <Year />

        <section className="asked" aria-labelledby="asked">
          <h2 id="asked">What a parent asks</h2>
          <div className="drawers">
            <Drawer q="Does she have to read?">No. She draws, she talks and she taps a face. The page can read itself out. A grown-up picks the language and sends the link.</Drawer>
            <Drawer q="Can she speak into the phone herself?">Say her line for her, just as she said it. That is the normal way. A child's own voice needs a code, and we give it to a family after a parent has signed a consent form. We have not tested the page with the speech of five-year-olds yet.</Drawer>
            <Drawer q="Can I hear her real voice in the comic?">If you allow it, a box plays the recording just as it is, and the page says that it is a real one. A recording of a person is never given to a model that makes speech, so nobody here has a copy of her voice.</Drawer>
            <Drawer q="And if the AI voice gets a word wrong?">Another model listens to each take, and code compares it with her line. If a word is off, the voice tries again. If it is off again, the box tells you which word. You can also let the real recording play.</Drawer>
            <Drawer q="He cannot read either. Can he use it?">Yes. His page comes in his language, with a button that reads it out. He taps a picture to hear it and a face to guess.</Drawer>
            <Drawer q="Which languages?">{LANGS.map((l) => LANGUAGES[l].english).join(', ').replace(/, (?=[^,]*$)/, ' and ')}. She can use one and he can use another. {LANGS.every((l) => LANGUAGES[l].checkedOn || l === 'en-IN') ? 'Native speakers have read all the pages.' : 'Machines helped with the pages in Indian languages. A page that no native speaker has read says so at its foot.'}</Drawer>
            <Drawer q="What if she says something she should not send?">Each line is checked before anybody hears it. Pretend fights and ghosts are fine. An address, a phone number or a real threat is not, and the page asks for another line. We keep no record of it.</Drawer>
            <Drawer q="What if the link ends up with somebody else?">Then they can open it, like a letter. Delete the comic from the phone that made it, and the link is dead at once. If that phone is lost, the comic still ends on its day.</Drawer>
            <Drawer q="What does it cost?">Nothing. There is a limit for each day, so that one visitor does not use up everybody's share. The sample story plays even then.</Drawer>
            <Drawer q="Does it work without internet?">The sample story and the drawing board do, once you have opened the page. The voices and the link need the internet.</Drawer>
          </div>
        </section>
      </main>
      <SiteFoot />
    </div>
  )
}

const Drawer = ({ q, children }: { q: string; children: ReactNode }) => (
  <details name="asked"><summary>{q}</summary><p>{children}</p></details>
)
