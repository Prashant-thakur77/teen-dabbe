import { PAPER_KEEPS_DAYS, SARVAM_KEEPS_DAYS } from '../../shared/keeping.ts'
import { NANA, NANA_MOUTH } from '../../shared/nana.ts'
import { Performer } from '../stage/Performer.tsx'
import { Asked } from '../families/Asked.tsx'
import { FirstEvening } from '../families/FirstEvening.tsx'
import { Letter } from '../families/Letter.tsx'
import { StampKey, WhoGets } from '../families/WhoGets.tsx'
import { Asks } from '../site/Asks.tsx'
import { SiteFoot } from '../site/Foot.tsx'
import { MANGO } from '../site/mango.ts'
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
          <div className="inside-note" id="keeps">
          <h3>What Sarvam may keep</h3>
          <p>
            Her words and recordings pass through Sarvam's models. {SARVAM_KEEPS_DAYS === 0
              ? 'Our account there is set to keep nothing of them.'
              : SARVAM_KEEPS_DAYS === null
                ? 'A setting of our account there decides how long Sarvam keeps them, and ours is not set to zero.'
                : `Our account there is set to delete them after ${SARVAM_KEEPS_DAYS} ${SARVAM_KEEPS_DAYS === 1 ? 'day' : 'days'}.`}{' '}
            Photos of written lines are different: Document AI may keep them for up to {PAPER_KEEPS_DAYS} days.
          </p>
          </div>
        </section>

        <FirstEvening>
          <p className="evening-note">Asking what comes next has been studied, though not with this page. In <a href="https://ies.ed.gov/ncee/wwc/Docs/InterventionReports/WWC_Dialogic_Reading_020807.pdf">five studies with over 300 children</a> of preschool age, adults looked at picture books with them, asked questions and let the child become the teller. The children's spoken language grew. That was in English, in the United States.</p>
        </FirstEvening>

        <Year />

        <Asked />
      </main>
      <SiteFoot short asks={<Asks who="nana" name="Her grandfather" ground="var(--pink-pale)" wait={1000} beside={(tapped) => <div className="last-box" aria-hidden="true"><b>4</b>{tapped && <Performer drawing={MANGO} face={null} playing={null} drawIn />}</div>}>{(p) => <Performer printed drawing={NANA} mouth={NANA_MOUTH} face={null} playing={p} />}</Asks>} />
    </div>
  )
}
