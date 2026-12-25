import '@fontsource-variable/baloo-2'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { takePass } from './keep.ts'
import { Comic } from './pages/Comic.tsx'
import { Home } from './pages/Home.tsx'
import { Listen } from './pages/Listen.tsx'
import { Make } from './pages/Make.tsx'
import { Missing } from './pages/Missing.tsx'
import { Paper } from './pages/Paper.tsx'
import { Results } from './pages/Results.tsx'
import { Try } from './pages/Try.tsx'
import './style.css'

function page(path: string) {
  if (path === '/') return <Home />
  if (path === '/make') return <Make />
  if (path === '/paper') return <Paper />
  if (path === '/results') return <Results />
  if (path === '/try' || path === '/judges') return <Try />
  const panel = /^\/listen\/([a-z0-9-]{1,24})$/.exec(path)?.[1]
  if (panel) return <Listen panel={panel} />
  const comic = /^\/c\/([\w-]{22})$/.exec(path)?.[1]
  if (comic) return <Comic id={comic} />
  return <Missing />
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

takePass()
createRoot(document.getElementById('app')!).render(<StrictMode>{page(location.pathname.replace(/\/+$/, '') || '/')}</StrictMode>)
