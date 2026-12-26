import { webLang } from '../../shared/languages.ts'
import { HOME, HOME_FOUR } from '../../shared/lines.ts'
import type { Lang, VoiceId } from '../../shared/types.ts'

/** `npm run demo` has no key. It plays saved replies, and those know four lines, each in one voice. */
export const NO_KEY = import.meta.env.VITE_SAMPLE_LINES === '1'
const LINES = [...HOME, HOME_FOUR]

/** Without a key a sample line can only be spoken by the voice it was saved in. */
export function savedVoice(line: string): { voice?: VoiceId } {
  const saved = NO_KEY && LINES.find((l) => l.line === line || l.tamil === line)
  return saved ? { voice: saved.voice } : {}
}

export function SampleLines({ lang, onPick }: { lang: Lang; onPick(line: string): void }) {
  // Only her grandfather's line was performed in Tamil first.
  const lines = lang === 'ta-IN' ? [{ ...HOME_FOUR, line: HOME_FOUR.tamil }] : LINES
  return (
    <section className="no-key" lang="en" aria-labelledby="no-key">
      <h2 id="no-key">No key here, so try {lines.length > 1 ? 'one of these lines' : 'this line'}</h2>
      <p>Saved in all four feelings, each in its own voice. Any other line needs a key in <code>.env</code>.</p>
      <ul>
        {lines.map((l) => (
          <li key={l.id}>
            <button type="button" className="quiet" onClick={() => onPick(l.line)}>
              <span lang={webLang(lang === 'ta-IN' ? 'ta-IN' : 'hi-IN')}>{l.line}</span>
              <small>{l.english}</small>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
