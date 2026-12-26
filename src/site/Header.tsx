import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { TRAYS } from '../../shared/label.ts'
import { Brand } from '../ui/Brand.tsx'
import { LINKS } from './links.ts'
import { movesItself } from './moveTo.ts'

const MENU = [{ href: '/', name: 'Guess the feeling', ink: 'paper' }, ...LINKS.filter((l) => l.href !== '/try'), { href: '/make', name: 'Make yours', ink: 'red' }] as const
/** The short way for whoever has three minutes. It stands under the six trays on a phone. */
const QUICK = LINKS.find((l) => l.href === '/try')!
const fetchFigures = () => import('./TrayFigure.tsx')
const TrayFigure = lazy(fetchFigures)

/** True on the first page of a visit. There the logo is pressed shut, box by box. */
const justCame = () => typeof navigation !== 'undefined' && !!navigation.activation && !navigation.activation.from

/** The bar of the public pages. It steps aside while one reads down and comes back on the way up. */
export function Header({ here }: { here?: string }) {
  const menu = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  /** The figures come with the first opening and stay. */
  const [seen, setSeen] = useState(false)
  /** On a wide screen they come when a pointer first nears the links. */
  const [near, setNear] = useState(false)
  const [fresh] = useState(justCame)
  const [bar, setBar] = useState<'at-top' | 'away' | 'back'>('at-top')

  useEffect(() => {
    let last = scrollY
    const look = () => {
      const y = scrollY
      if (y < 80) setBar('at-top')
      else if (movesItself()) setBar('away')
      else if (Math.abs(y - last) > 6) setBar(y > last ? 'away' : 'back')
      last = y
    }
    // Somebody can arrive in the middle: by a link to a part of the page, or by loading it again.
    if (last >= 80) setBar('back')
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [])

  const show = () => {
    menu.current?.showModal()
    setOpen(true)
    setSeen(true)
  }
  return (
    <header className={`topbar ${bar}${fresh ? ' fresh' : ''}`}>
      <Brand />
      <nav className="links" aria-label="Pages" onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)}>
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} aria-current={here === l.href ? 'page' : undefined}>
            {l.name}
            <span className={`opens ink-${l.ink}`} aria-hidden="true">
              {near && <Suspense><TrayFigure of={l.href} /></Suspense>}
              <span className="print" lang="hi">{TRAYS[l.href]}</span>
            </span>
          </a>
        ))}
      </nav>
      <a className="button small" href="/make">Make yours</a>
      <button type="button" className="menu-button" aria-expanded={open} aria-controls="menu" onPointerEnter={fetchFigures} onFocus={fetchFigures} onClick={show}><i /><span>Menu</span></button>
      <dialog id="menu" className="menu" ref={menu} aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top">
          <Brand />
          <button type="button" className="menu-button" onClick={() => menu.current?.close()}><i /><span>Close</span></button>
        </div>
        <nav aria-label="Pages">
          {MENU.map((l) => (
            <a key={l.href} href={l.href} className={`band ink-${l.ink}`} aria-current={here === l.href ? 'page' : undefined}>
              <span className="band-words"><span>{l.name}</span> <span className="print" lang="hi">{TRAYS[l.href]}</span></span>
              {seen && <Suspense><TrayFigure of={l.href} /></Suspense>}
            </a>
          ))}
          <a href={QUICK.href} className="band slim" aria-current={here === QUICK.href ? 'page' : undefined}><span className="band-words"><span>{QUICK.name}</span></span></a>
        </nav>
      </dialog>
    </header>
  )
}
