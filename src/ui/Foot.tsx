import { LANGUAGES } from '../../shared/languages.ts'
import { areStandins } from '../clips.ts'
import { Lamp } from './Lamp.tsx'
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
      <Lamp />
      {/* These pages are in English only, so they are not offered on a page in another language. */}
      {lang === 'en-IN' && (
        <nav aria-label="More">
          <a href="/">Guess first</a>
          <a href="/make">Make a comic</a>
          <a href="/paper">Draw on paper</a>
          <a href="/families">For families</a>
          <a href="/how">How it works</a>
        </nav>
      )}
    </footer>
  )
}
