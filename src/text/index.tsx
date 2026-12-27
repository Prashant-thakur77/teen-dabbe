import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Lang } from '../../shared/types.ts'
import type { ApiFail } from '../api.ts'
import { langOf, LANGUAGES, webLang } from '../../shared/languages.ts'
import { en, type Text } from './en.ts'
import { OWN_NAMES } from './own-names.ts'

type Pack = { text: Text; font?: string; lang?: Lang }

/** The letters of a script that the page does not always carry. */
const LETTERS: Partial<Record<Lang, [font: string, load: () => Promise<unknown>]>> = {
  'ta-IN': ['Baloo Thambi 2 Variable', () => import('@fontsource-variable/baloo-thambi-2')],
  'bn-IN': ['Baloo Da 2 Variable', () => import('@fontsource-variable/baloo-da-2')],
  'te-IN': ['Baloo Tammudu 2 Variable', () => import('@fontsource-variable/baloo-tammudu-2')],
  'kn-IN': ['Baloo Tamma 2 Variable', () => import('@fontsource-variable/baloo-tamma-2')],
  'ml-IN': ['Baloo Chettan 2 Variable', () => import('@fontsource-variable/baloo-chettan-2')],
  'gu-IN': ['Baloo Bhai 2 Variable', () => import('@fontsource-variable/baloo-bhai-2')],
  'pa-IN': ['Baloo Paaji 2 Variable', () => import('@fontsource-variable/baloo-paaji-2')],
  'od-IN': ['Baloo Bhaina 2 Variable', () => import('@fontsource-variable/baloo-bhaina-2')],
}

/** A line keeps its own letters on a page in another language. Gives the name of their font, once it is asked for. */
export function useLetters(line: string, lang: Lang): string | undefined {
  const page = useContext(Tongue)
  const own = langOf(line, lang)
  const font = own === page ? undefined : LETTERS[own]
  useEffect(() => void font?.[1]().catch(() => {}), [font])
  return font?.[0]
}

async function withLetters(lang: Lang, text: Promise<Text>): Promise<Pack> {
  const [font, load] = LETTERS[lang]!
  const [words] = await Promise.all([text, load()])
  return { text: words, font }
}

/** Words and letters for one language, fetched only when a page needs them. */
const PACKS: Record<Lang, () => Promise<Pack>> = {
  'en-IN': async () => ({ text: en }),
  'hi-IN': async () => ({ text: (await import('./hi.ts')).hi }),
  'mr-IN': async () => ({ text: (await import('./mr.ts')).mr }),
  'ta-IN': () => withLetters('ta-IN', import('./ta.ts').then((m) => m.ta)),
  'bn-IN': () => withLetters('bn-IN', import('./bn.ts').then((m) => m.bn)),
  'te-IN': () => withLetters('te-IN', import('./te.ts').then((m) => m.te)),
  'kn-IN': () => withLetters('kn-IN', import('./kn.ts').then((m) => m.kn)),
  'ml-IN': () => withLetters('ml-IN', import('./ml.ts').then((m) => m.ml)),
  'gu-IN': () => withLetters('gu-IN', import('./gu.ts').then((m) => m.gu)),
  'pa-IN': () => withLetters('pa-IN', import('./pa.ts').then((m) => m.pa)),
  'od-IN': () => withLetters('od-IN', import('./od.ts').then((m) => m.od)),
}

/** The words of one language, for a message to someone who reads it. */
export const textIn = (lang: Lang): Promise<Text> => PACKS[lang]().then((p) => p.text, () => en)

const Words = createContext<Text>(en)
export const useText = (): Text => useContext(Words)
const Tongue = createContext<Lang>('en-IN')
/** The language the page speaks. */
export const useLang = (): Lang => useContext(Tongue)

/** "2 January", the way this language says it. */
export function dayIn(lang: Lang, when: number): string {
  const own = OWN_NAMES[lang], on = new Date(when)
  if (own) return `${on.getDate()} ${own.months[on.getMonth()]}`
  return new Intl.DateTimeFormat(`${webLang(lang)}-u-nu-latn`, { day: 'numeric', month: 'long' }).format(on)
}

/** The name of a day of the week. 0 is Sunday. */
export const weekdayIn = (lang: Lang, day: number, size: 'short' | 'long'): string =>
  OWN_NAMES[lang]?.[size === 'short' ? 'short' : 'days'][day]
    ?? new Intl.DateTimeFormat(webLang(lang), { weekday: size }).format(new Date(2027, 0, 3 + day))

/** A language's name in the letters of the page it stands on: Tamil is "तमिल" on a Hindi page. */
export function langName(l: Lang, page: Lang): string {
  if (page === 'en-IN') return LANGUAGES[l].english
  return OWN_NAMES[page]?.langs[l]
    ?? new Intl.DisplayNames([webLang(page)], { type: 'language', fallback: 'none' }).of(webLang(l).slice(0, 2))
    ?? LANGUAGES[l].own
}

/** Puts numbers and names into a line. */
export const fill = (line: string, parts: Record<string, string | number>): string =>
  line.replace(/\{(\w+)\}/g, (all, key: string) => String(parts[key] ?? all))

/** English pages show the server's own sentence. Others get the nearest line in their language. */
export function sayFail(e: Pick<ApiFail, 'code' | 'message'>, t: Text): string {
  if (t === en) return e.message
  switch (e.code) {
    case 'offline': return t.offline
    case 'limit_you':
    case 'limit_all': return t.limit
    case 'voice_busy':
    case 'voice_off': return t.busy
    case 'not_for_children': return t.unfit
    case 'too_private': return t.tooPrivate
    case 'unkind': return t.unkind
    case 'tell_someone': return t.tellSomeone
    case 'gone': return t.ended
    case 'not_found': return t.missing
    default: return t.broke
  }
}

/** A few words in another language than the page around them, such as a note to the maker on the other reader's page. */
export function Aside({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [pack, setPack] = useState<Pack | null>(lang === 'en-IN' ? { text: en } : null)
  useEffect(() => {
    let gone = false
    void PACKS[lang]().then((p) => !gone && setPack(p), () => !gone && setPack({ text: en }))
    return () => {
      gone = true
    }
  }, [lang])
  if (!pack) return null
  const spoken = pack.text === en ? 'en-IN' : lang
  return (
    <div className="aside" lang={webLang(spoken)} style={{ fontFamily: `'${pack.font ?? 'Baloo 2 Variable'}', 'Baloo 2 Variable', system-ui, sans-serif` }}>
      <Words.Provider value={pack.text}><Tongue.Provider value={spoken}>{children}</Tongue.Provider></Words.Provider>
    </div>
  )
}

/** Everything inside speaks this language. Until it has loaded, nothing is shown in a wrong one. */
export function InLanguage({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [pack, setPack] = useState<Pack | null>(lang === 'en-IN' ? { text: en, lang } : null)
  useEffect(() => {
    let gone = false
    PACKS[lang]()
      .catch((): Pack => ({ text: en }))
      .then((p) => {
        if (gone) return
        setPack({ ...p, lang: p.text === en ? 'en-IN' : lang })
        document.documentElement.lang = p.text === en ? 'en' : webLang(lang)
        document.documentElement.style.setProperty('--letters', p.font ? `'${p.font}'` : "'Baloo 2 Variable'")
      })
    return () => {
      gone = true
    }
  }, [lang])
  if (!pack) return null
  return <Words.Provider value={pack.text}><Tongue.Provider value={pack.lang ?? 'en-IN'}>{children}</Tongue.Provider></Words.Provider>
}
