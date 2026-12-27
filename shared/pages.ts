/** Every address that shows something, with the name its tab gets. */
const PAGES: [RegExp, string][] = [
  [/^\/$/, 'Teen Dabbe: three boxes that talk'],
  [/^\/make$/, 'Make a comic'],
  [/^\/paper$/, 'Draw on paper'],
  [/^\/how$/, 'How it works'],
  [/^\/voices$/, 'The voices'],
  [/^\/play$/, 'Play'],
  [/^\/families$/, 'For families'],
  [/^\/builders$/, 'For builders'],
  [/^\/results$/, 'What we measured'],
  [/^\/(?:try|judges)$/, 'Three steps for judges'],
  [/^\/listen\/[a-z0-9-]{1,24}$/, 'Listening test'],
  [/^\/c\/[\w-]{22}$/, 'A comic for you'],
]

const trim = (path: string) => path.replace(/\/+$/, '') || '/'
const find = (path: string) => PAGES.find(([at]) => at.test(trim(path)))
export const isPage = (path: string): boolean => !!find(path)
export function titleOf(path: string): string {
  const name = find(path)?.[1] ?? 'Nothing here'
  return name.startsWith('Teen Dabbe') ? name : `${name} · Teen Dabbe`
}

/** Around the part of the page file that only the home page shows. The service worker looks for the same two marks. */
export const FIRST_START = '<!--first-->'
export const FIRST_END = '<!--/first-->'
export const withoutFirst = (html: string): string => html.replace(/<!--first-->[\s\S]*<!--\/first-->/, '')
