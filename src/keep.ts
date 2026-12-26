import { webLang } from '../shared/languages.ts'
import type { Names } from '../shared/names.ts'
import { isLang, LANGS, type Lang } from '../shared/types.ts'
import { drop, keep, kept, keptJson } from './store.ts'

/** The comics made in this browser. The key lets their maker see the guesses and delete them. */
export type Mine = { id: string; ownerKey: string; expires: number; names?: Names }
const KEY = 'td.comics.v1'

export function myComics(): Mine[] {
  const list = keptJson(KEY)
  return Array.isArray(list) ? (list as Mine[]).filter((c) => c.expires > Date.now()) : []
}

const save = (list: Mine[]) => void keep(KEY, JSON.stringify(list))
export const keepComic = (c: Mine): void => save([c, ...myComics()])
export const forgetComic = (id: string): void => save(myComics().filter((c) => c.id !== id))
export const mineOf = (id: string): Mine | undefined => myComics().find((c) => c.id === id)

const SHARE = 'td.share'
/** True only after a grown-up ticked the box for it on the link form. Off until then. */
export const sharesCounts = (): boolean => kept(SHARE) === 'yes'
export const setSharesCounts = (yes: boolean): void => (yes ? void keep(SHARE, 'yes') : drop(SHARE))

/** A link that ends in `#pass=` raises the daily limit in this browser. The part after # never reaches a server's log. */
export function takePass(): void {
  const pass = /^#pass=([\w-]{1,80})$/.exec(location.hash)?.[1]
  if (!pass) return
  keep('td.judge', pass)
  history.replaceState(null, '', location.pathname + location.search)
}
export const passOf = (): string | null => kept('td.judge')

const PAGE = 'td.page'
/** Whether the maker's page is in her language. Until someone picks, the browser's own language decides. */
export function hersIsShown(hers: Lang): boolean {
  const picked = kept(PAGE)
  return picked ? picked === 'hers' : navigator.language.slice(0, 2) === webLang(hers).slice(0, 2)
}
export const showHers = (yes: boolean): void => void keep(PAGE, yes ? 'hers' : 'english')

const READS = 'td.reads'
/** The language of the last comic opened here, or of the browser, so "it has ended" can be said in it too. */
export function readsIn(): Lang {
  const last = kept(READS)
  if (isLang(last)) return last
  const known = navigator.languages.map((l) => LANGS.find((ours) => webLang(ours).slice(0, 2) === l.slice(0, 2)))
  return known.find(Boolean) ?? 'en-IN'
}
export const keepReads = (lang: Lang): void => void keep(READS, lang)

const DONE = 'td.done'
const done = (): string[] => {
  const list = keptJson(DONE)
  return Array.isArray(list) ? list.map(String) : []
}
/** A link can be opened on two phones. Only the one that guessed a box may say "you heard", and only the one that sent box four "sent". */
export const doneHere = (id: string, what: number | 'four'): boolean => done().includes(`${id} ${what}`)
/** Set before a guess is sent, because its answer can get lost on the way back. */
export const keepDone = (id: string, what: number | 'four'): void =>
  void keep(DONE, JSON.stringify([`${id} ${what}`, ...done().filter((d) => d !== `${id} ${what}`)].slice(0, 80)))
/** Somebody else was first after all. */
export const dropDone = (id: string, what: number): void => void keep(DONE, JSON.stringify(done().filter((d) => d !== `${id} ${what}`)))

const STEPS = 'td.steps'
/** Which of the three steps on /try were really done in this browser, so the king there can tick them off. */
export const stepsDone = (): number[] => {
  const list = keptJson(STEPS)
  return Array.isArray(list) ? list.map(Number) : []
}
export const stepDone = (n: 1 | 2 | 3): void => { if (!stepsDone().includes(n)) void keep(STEPS, JSON.stringify([...stepsDone(), n])) }

const FOUR = 'td.fourkeys'
const fourKeys = (): Record<string, string> => {
  const keys = keptJson(FOUR)
  return keys && typeof keys === 'object' && !Array.isArray(keys) ? (keys as Record<string, string>) : {}
}
/** The phone that drew box four may see its answer. Anyone else with the link waits for the guess. */
export const fourKeyOf = (id: string): string | undefined => fourKeys()[id]
/** Made here before the box is sent, so that sending it twice is still one box. */
export function makeFourKey(id: string): string {
  const key = fourKeyOf(id) ?? crypto.randomUUID()
  keep(FOUR, JSON.stringify(Object.fromEntries([[id, key], ...Object.entries(fourKeys())].slice(0, 40))))
  return key
}
