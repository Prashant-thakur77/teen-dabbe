import { webLang } from '../shared/languages.ts'
import type { Names } from '../shared/names.ts'
import { isLang, LANGS, type Lang } from '../shared/types.ts'

/** The comics made in this browser. The key lets their maker see the guesses and delete them. */
export type Mine = { id: string; ownerKey: string; expires: number; names?: Names }
const KEY = 'td.comics.v1'

export function myComics(): Mine[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Mine[]
    return list.filter((c) => c.expires > Date.now())
  } catch {
    return []
  }
}

const save = (list: Mine[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Without storage the link still works. Only the way back to it is lost.
  }
}
export const keepComic = (c: Mine): void => save([c, ...myComics()])
export const forgetComic = (id: string): void => save(myComics().filter((c) => c.id !== id))
export const mineOf = (id: string): Mine | undefined => myComics().find((c) => c.id === id)

const SHARE = 'td.share'
/** True only after a grown-up ticked the box for it on the link form. Off until then. */
export const sharesCounts = (): boolean => {
  try {
    return localStorage.getItem(SHARE) === 'yes'
  } catch {
    return false
  }
}
export const setSharesCounts = (yes: boolean): void => {
  try {
    if (yes) localStorage.setItem(SHARE, 'yes')
    else localStorage.removeItem(SHARE)
  } catch {
    // Stays off.
  }
}

/** A link that ends in `#pass=` raises the daily limit in this browser. The part after # never reaches a server's log. */
export function takePass(): void {
  const pass = /^#pass=([\w-]{1,80})$/.exec(location.hash)?.[1]
  if (!pass) return
  try {
    localStorage.setItem('td.judge', pass)
  } catch {
    // The usual limit stays.
  }
  history.replaceState(null, '', location.pathname + location.search)
}

const PAGE = 'td.page'
/** Whether the maker's page is in her language. Until someone picks, the browser's own language decides. */
export function hersIsShown(hers: Lang): boolean {
  try {
    const picked = localStorage.getItem(PAGE)
    if (picked) return picked === 'hers'
  } catch {
    // Falls through to the browser's language.
  }
  return navigator.language.slice(0, 2) === webLang(hers).slice(0, 2)
}
export function showHers(yes: boolean): void {
  try {
    localStorage.setItem(PAGE, yes ? 'hers' : 'english')
  } catch {
    // Holds until the page is closed.
  }
}

const READS = 'td.reads'
/** The language of the last comic opened here, or of the browser, so "it has ended" can be said in it too. */
export function readsIn(): Lang {
  try {
    const kept = localStorage.getItem(READS)
    if (isLang(kept)) return kept
  } catch {
    // Falls through to the browser's languages.
  }
  const known = navigator.languages.map((l) => LANGS.find((ours) => webLang(ours).slice(0, 2) === l.slice(0, 2)))
  return known.find(Boolean) ?? 'en-IN'
}
export function keepReads(lang: Lang): void {
  try {
    localStorage.setItem(READS, lang)
  } catch {
    // English then.
  }
}

const DONE = 'td.done'
const done = (): string[] => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(DONE) ?? '[]')
    return Array.isArray(kept) ? kept.map(String) : []
  } catch {
    return []
  }
}
/** A link can be opened on two phones. Only the one that guessed a box may say "you heard", and only the one that sent box four "sent". */
export const doneHere = (id: string, what: number | 'four'): boolean => done().includes(`${id} ${what}`)
export function keepDone(id: string, what: number | 'four'): void {
  try {
    localStorage.setItem(DONE, JSON.stringify([`${id} ${what}`, ...done()].slice(0, 80)))
  } catch {
    // Then this phone speaks of the guess as somebody else's after a reload.
  }
}

const FOUR = 'td.fourkeys'
type FourKeys = Record<string, string>
const fourKeys = (): FourKeys => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(FOUR) ?? '{}')
    return kept && typeof kept === 'object' && !Array.isArray(kept) ? (kept as FourKeys) : {}
  } catch {
    return {}
  }
}
/** The phone that drew box four may see its answer. Anyone else with the link waits for the guess. */
export const fourKeyOf = (id: string): string | undefined => fourKeys()[id]
export function keepFourKey(id: string, key: string): void {
  try {
    localStorage.setItem(FOUR, JSON.stringify(Object.fromEntries([[id, key], ...Object.entries(fourKeys())].slice(0, 40))))
  } catch {
    // Then this phone waits for the guess like everybody else.
  }
}
