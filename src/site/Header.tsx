import { useEffect, useRef, useState } from 'react'
import { Brand } from '../ui/Brand.tsx'
import { LINKS } from './links.ts'

/** True on the first page of a visit. There the logo is pressed shut, box by box. */
const justCame = () => typeof navigation !== 'undefined' && !!navigation.activation && !navigation.activation.from

/** The bar of the public pages. It steps aside while one reads down and comes back on the way up. */
export function Header({ here }: { here?: string }) {
  const menu = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [fresh] = useState(justCame)
  const [bar, setBar] = useState<'at-top' | 'away' | 'back'>('at-top')

  useEffect(() => {
    let last = scrollY
    const look = () => {
      const y = scrollY
      if (y < 80) setBar('at-top')
      else if (Math.abs(y - last) > 6) setBar(y > last ? 'away' : 'back')
      last = y
    }
    look()
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [])

  const show = () => {
    menu.current?.showModal()
    setOpen(true)
  }
  return (
    <header className={`topbar ${bar}${fresh ? ' fresh' : ''}`}>
      <Brand />
      <nav className="links" aria-label="Pages">
        {LINKS.map((l) => <a key={l.href} href={l.href} aria-current={here === l.href ? 'page' : undefined}>{l.name}</a>)}
      </nav>
      <a className="button small" href="/make">Make yours</a>
      <button type="button" className="menu-button" aria-expanded={open} aria-controls="menu" onClick={show}><i /><span>Menu</span></button>
      <dialog id="menu" className="menu" ref={menu} aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top">
          <Brand />
          <button type="button" className="menu-button" onClick={() => menu.current?.close()}><i /><span>Close</span></button>
        </div>
        <nav aria-label="Pages">
          <a href="/" className="band ink-paper" aria-current={here === '/' ? 'page' : undefined}><b>1</b> Guess the feeling</a>
          {LINKS.map((l, i) => <a key={l.href} href={l.href} className={`band ink-${l.ink}`} aria-current={here === l.href ? 'page' : undefined}><b>{i + 2}</b> {l.name}</a>)}
          <a href="/make" className="band ink-red"><b>6</b> Make yours</a>
        </nav>
      </dialog>
    </header>
  )
}
