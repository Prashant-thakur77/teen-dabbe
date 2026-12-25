import { LANGUAGES } from '../../shared/languages.ts'
import { areStandins } from '../clips.ts'
import { useLang, useText } from '../text/index.tsx'

export function Foot() {
  const t = useText()
  const lang = useLang()
  return (
    <footer className="foot">
      <p>
        {t.aiVoice} {lang === 'en-IN' ? 'Mithi and her grandfather are a made-up family.' : !LANGUAGES[lang].checkedOn && t.notChecked}
        {areStandins && <span lang="en"> These are stand-in sounds. The real voices are not in yet.</span>}
      </p>
      {/* These pages are in English only, so they are not offered on a page in another language. */}
      {lang === 'en-IN' && (
        <nav aria-label="More">
          <a href="/make">Make a comic</a>
          <a href="/paper">Draw on paper</a>
          <a href="/">Guess first</a>
          <a href="/results">What people heard</a>
          <a href="/try">How it works</a>
        </nav>
      )}
    </footer>
  )
}
