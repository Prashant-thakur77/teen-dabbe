import '@fontsource-variable/baloo-2'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Comic } from './pages/Comic.tsx'
import { Home } from './pages/Home.tsx'
import { Make } from './pages/Make.tsx'
import { Missing } from './pages/Missing.tsx'
import './style.css'

function page(path: string) {
  if (path === '/') return <Home />
  if (path === '/make') return <Make />
  const comic = /^\/c\/([\w-]{22})$/.exec(path)?.[1]
  if (comic) return <Comic id={comic} />
  return <Missing />
}

createRoot(document.getElementById('app')!).render(<StrictMode>{page(location.pathname.replace(/\/+$/, '') || '/')}</StrictMode>)
