import { useState } from 'react'
import { Icon } from '../ui/icons.tsx'

/** Lines for a terminal, with a button that copies them. */
export function Command({ children }: { children: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => navigator.clipboard.writeText(children).then(() => setCopied(true), () => {})
  return (
    <div className="command">
      <pre aria-label="Lines for a terminal"><code>{children.split('\n').map((line) => <span key={line} className="cmd">{line}</span>)}</code></pre>
      <button type="button" className="quiet" onClick={() => void copy()}><Icon name={copied ? 'yes' : 'copy'} /> <span role="status">{copied ? 'Copied' : 'Copy'}</span></button>
    </div>
  )
}
