import { useState } from 'react'
import { useText } from '../text/index.tsx'
import { Icon } from './icons.tsx'

const root = document.documentElement

/** Turns the family's screens dark for bedtime. `public/slide.js` puts the choice back before the next page is painted. */
export function Lamp() {
  const t = useText()
  const [on, setOn] = useState('night' in root.dataset)
  const turn = () => {
    const now = !on
    if (now) root.dataset.night = ''
    else delete root.dataset.night
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', now ? '#0b1243' : '#ffc22e')
    try { localStorage.setItem('lamp', now ? 'on' : 'off') } catch { /* A private window forgets it, and nothing else changes. */ }
    setOn(now)
  }
  return <button type="button" className="lamp" aria-pressed={on} onClick={turn}><Icon name="lamp" /> {t.lamp}</button>
}
