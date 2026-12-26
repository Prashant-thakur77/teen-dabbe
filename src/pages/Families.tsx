import { PAPER_KEEPS_DAYS, SARVAM_KEEPS_DAYS } from '../../shared/keeping.ts'
import { NANA, NANA_MOUTH } from '../../shared/nana.ts'
import { Performer } from '../stage/Performer.tsx'
import { Asked } from '../families/Asked.tsx'
import { FirstEvening } from '../families/FirstEvening.tsx'
import { Letter } from '../families/Letter.tsx'
import { StampKey, WhoGets } from '../families/WhoGets.tsx'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { Header } from '../site/Header.tsx'
import { Year } from '../weekly/Year.tsx'
import '../families/families.css'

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
          <WhoGets />
          <StampKey />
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
          </div>
          <FirstEvening />
          <p className="evening-note">Asking what comes next has been studied, though not with this page. In <a href="https://ies.ed.gov/ncee/wwc/Docs/InterventionReports/WWC_Dialogic_Reading_020807.pdf">five studies with over 300 children</a> of preschool age, adults looked at picture books with them, asked questions and let the child become the teller. The children's spoken language grew. That was in English, in the United States.</p>
        </section>

        <Year />

        <Asked />
      </main>
      <SiteFoot short asks={<Asks who="nana" name="Her grandfather" ground="var(--pink-pale)">{(p) => <Performer printed drawing={NANA} mouth={NANA_MOUTH} face={null} playing={p} />}</Asks>} />
    </div>
  )
}
