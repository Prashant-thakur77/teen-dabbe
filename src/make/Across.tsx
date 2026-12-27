import type { Lang } from '../../shared/types.ts'
import { fill, langName, useLang, useText } from '../text/index.tsx'
import { webLang } from '../../shared/languages.ts'

/** How each box reaches the other reader. `line` is what he hears, in `lang`. */
export type Crossed = { n: number; state: 'working' | 'done' | 'stays' | 'same' | 'tape' | 'silent'; line?: string; lang?: Lang }

/** Every box with the words he will hear. A box that stays in her language says so, because nobody else tells the parent. */
export function Across({ rows, theirs }: { rows: Crossed[]; theirs: Lang }) {
  const t = useText()
  const page = useLang()
  if (!rows.length) return null
  const note = { working: fill(t.crossing, { lang: langName(theirs, page) }), stays: t.staysOwn, tape: t.tapeBox, silent: t.silent, done: '', same: '' }
  return (
    <ol className="across" aria-live="polite">
      {rows.map(({ n, state, line, lang }) => (
        <li key={n} data-state={state}>
          <b>{fill(t.box, { n })}</b>
          {line && state !== 'silent' && state !== 'working' && <q lang={webLang(lang ?? theirs)}>{line}</q>}
          {note[state] && <small>{note[state]}</small>}
        </li>
      ))}
    </ol>
  )
}
