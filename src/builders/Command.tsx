import { useState } from 'react'
import { Icon } from '../ui/icons.tsx'

/** Lines for a terminal, with a button that copies them. */
export function Command({ children }: { children: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => navigator.clipboard.writeText(children).then(() => setCopied(true), () => {})
  return (
    <div className="command">
      <pre tabIndex={0} aria-label="Lines for a terminal"><code>{children}</code></pre>
      <button type="button" className="quiet" onClick={() => void copy()}><Icon name={copied ? 'yes' : 'next'} /> <span role="status">{copied ? 'Copied' : 'Copy'}</span></button>
    </div>
  )
}
