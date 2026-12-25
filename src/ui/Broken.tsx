import { Component, type ReactNode } from 'react'
import { readsInLink } from '../../shared/names.ts'
import { readsIn } from '../keep.ts'
import { InLanguage, useText } from '../text/index.tsx'
import { Brand } from './Brand.tsx'

/** If a page breaks while it is open, it says so and offers a fresh start. Without this it would just go blank. */
export class Unbroken extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  override render() {
    if (!this.state.broken) return this.props.children
    const family = location.pathname.startsWith('/c/')
    return <InLanguage lang={family ? (readsInLink(location.hash) ?? readsIn()) : 'en-IN'}><Broken /></InLanguage>
  }
}

function Broken() {
  const t = useText()
  return (
    <div className="page">
      <header className="top"><Brand /></header>
      <main className="plain">
        <div role="alert"><h1>{t.broke}</h1></div>
        <button type="button" className="button" onClick={() => location.reload()}>{t.tryAgain}</button>
      </main>
    </div>
  )
}
