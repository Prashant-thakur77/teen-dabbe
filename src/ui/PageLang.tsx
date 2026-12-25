import { LANGUAGES, webLang } from '../../shared/languages.ts'
import type { Lang } from '../../shared/types.ts'

/** Turns the whole page between English and the child's language. */
export function PageLang({ lang, hers, onHers }: { lang: Lang; hers: boolean; onHers(yes: boolean): void }) {
  if (lang === 'en-IN') return null
  return (
    <button type="button" className="quiet" lang={hers ? 'en' : webLang(lang)} onClick={() => onHers(!hers)}>
      <span className="unseen" lang="en">Show this page in </span>{hers ? 'English' : LANGUAGES[lang].own}
    </button>
  )
}
