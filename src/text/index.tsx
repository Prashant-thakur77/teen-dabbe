import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Lang } from '../../shared/types.ts'
import type { ApiFail } from '../api.ts'
import { LANGUAGES, webLang } from '../../shared/languages.ts'
import { en, type Text } from './en.ts'
import { OWN_NAMES } from './own-names.ts'

type Pack = { text: Text; font?: string; lang?: Lang }

/** Words and letters for one language, fetched only when a page needs them. */
const PACKS: Record<Lang, () => Promise<Pack>> = {
  'en-IN': async () => ({ text: en }),
  'hi-IN': async () => ({ text: (await import('./hi.ts')).hi }),
  'mr-IN': async () => ({ text: (await import('./mr.ts')).mr }),
  'ta-IN': async () => (await import('@fontsource-variable/baloo-thambi-2'), { text: (await import('./ta.ts')).ta, font: 'Baloo Thambi 2 Variable' }),
  'bn-IN': async () => (await import('@fontsource-variable/baloo-da-2'), { text: (await import('./bn.ts')).bn, font: 'Baloo Da 2 Variable' }),
  'te-IN': async () => (await import('@fontsource-variable/baloo-tammudu-2'), { text: (await import('./te.ts')).te, font: 'Baloo Tammudu 2 Variable' }),
  'kn-IN': async () => (await import('@fontsource-variable/baloo-tamma-2'), { text: (await import('./kn.ts')).kn, font: 'Baloo Tamma 2 Variable' }),
  'ml-IN': async () => (await import('@fontsource-variable/baloo-chettan-2'), { text: (await import('./ml.ts')).ml, font: 'Baloo Chettan 2 Variable' }),
  'gu-IN': async () => (await import('@fontsource-variable/baloo-bhai-2'), { text: (await import('./gu.ts')).gu, font: 'Baloo Bhai 2 Variable' }),
  'pa-IN': async () => (await import('@fontsource-variable/baloo-paaji-2'), { text: (await import('./pa.ts')).pa, font: 'Baloo Paaji 2 Variable' }),
  'od-IN': async () => (await import('@fontsource-variable/baloo-bhaina-2'), { text: (await import('./od.ts')).od, font: 'Baloo Bhaina 2 Variable' }),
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
