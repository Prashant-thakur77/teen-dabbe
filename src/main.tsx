import '@fontsource-variable/baloo-2'
import { StrictMode, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { titleOf } from '../shared/pages.ts'
import { takePass } from './keep.ts'
import { Home } from './pages/Home.tsx'
import './base.css'
import './style.css'
import './site/site.css'
import './night.css'
import { Unbroken } from './ui/Broken.tsx'
import { keepFocus } from './ui/focus.ts'

/** The first page comes with the script. Every other one is fetched when it is opened. */
async function page(path: string): Promise<ReactNode> {
  if (path === '/') return <Home />
  if (path === '/make') return make((await import('./pages/Make.tsx')).Make)
  if (path === '/paper') return make((await import('./pages/Paper.tsx')).Paper)
  if (path === '/how') return make((await import('./pages/How.tsx')).How)
  if (path === '/voices') return make((await import('./pages/Voices.tsx')).Voices)
  if (path === '/play') return make((await import('./pages/Play.tsx')).Play)
  if (path === '/families') return make((await import('./pages/Families.tsx')).Families)
  if (path === '/builders') return make((await import('./pages/Builders.tsx')).Builders)
  if (path === '/results') return make((await import('./pages/Results.tsx')).Results)
  if (path === '/try' || path === '/judges') return make((await import('./pages/Try.tsx')).Try)
  const panel = /^\/listen\/([a-z0-9-]{1,24})$/.exec(path)?.[1]
  if (panel) {
    const { Listen } = await import('./pages/Listen.tsx')
    return <Listen panel={panel} />
  }
  const comic = /^\/c\/([\w-]{22})$/.exec(path)?.[1]
  if (comic) {
    const { Comic } = await import('./pages/Comic.tsx')
    return <Comic id={comic} />
  }
  return make((await import('./pages/Missing.tsx')).Missing)
}
/** A link to a part of a page is followed before that part is drawn. So it is followed once more when it is there. */
function Arrived({ children }: { children: ReactNode }) {
  useEffect(() => {
    const fresh = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate'
    const part = /^#[\w-]+$/.test(location.hash) && document.getElementById(location.hash.slice(1))
    if (fresh && part) location.replace(location.hash)
  }, [])
  return children
}
const make = (Page: () => ReactNode) => <Page />

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

/** On a slow device the browser gives up the slide from one page to the next. The page is there all the same. */
addEventListener('unhandledrejection', (e) => {
  if (e.reason instanceof DOMException && /^Transition was/.test(e.reason.message)) e.preventDefault()
})

takePass()
keepFocus()
document.title = titleOf(location.pathname)
const root = createRoot(document.getElementById('app')!)
void page(location.pathname.replace(/\/+$/, '') || '/')
  .catch(() => <main className="plain"><h1>This page did not load.</h1><a className="button" href={location.pathname}>Try again</a></main>)
  .then((shown) => root.render(<StrictMode><Unbroken><Arrived>{shown}</Arrived></Unbroken></StrictMode>))
