import '@fontsource-variable/baloo-2'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Home } from './pages/Home.tsx'
import { Make } from './pages/Make.tsx'
import { Missing } from './pages/Missing.tsx'
import './style.css'

function page(path: string) {
  if (path === '/') return <Home />
  if (path === '/make') return <Make />
  return <Missing />
}

createRoot(document.getElementById('app')!).render(<StrictMode>{page(location.pathname.replace(/\/+$/, '') || '/')}</StrictMode>)
