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

export function Brand() {
  return (
    <a href="/" className="brand" aria-label="Teen Dabbe, three boxes. Home">
      <svg viewBox="0 0 92 34" aria-hidden="true">
        <path d="M4 6l22-2 1 24-23 1zM35 5l22 1-1 23-22-1zM66 4l22 2-2 23-21-1z" />
        <path className="b1" d="M10 21l3-9 4 6 4-7 2 10z" />
        <path className="b2" d="M40 21q6-13 12 0" />
        <path className="b3" d="M71 12v.1M81 12v.1M70 18q6 7 12 0" />
      </svg>
      <span>Teen Dabbe <small>three boxes</small></span>
    </a>
  )
}
