import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

/** On one's own computer the link begins with "localhost", and a phone would look for it on itself. */
export const onlyHere = (url: string): boolean => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url)

/** A link as a code for a phone's camera. */
export function Qr({ url, label }: { url: string; label: string }) {
  return onlyHere(url) ? <p className="qr no-code" lang="en">No code here: this page runs on your computer, and a phone cannot reach it. Online there is one.</p> : <Code url={url} label={label} />
}

function Code({ url, label }: { url: string; label: string }) {
  const { cells, path } = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(url)
    q.make()
    const n = q.getModuleCount()
    const dark = Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)] as const).filter(([x, y]) => q.isDark(y, x))
    return { cells: n, path: dark.map(([x, y]) => `M${x + 2} ${y + 2}h1v1h-1z`).join('') }
  }, [url])
  return <svg className="qr" viewBox={`0 0 ${cells + 4} ${cells + 4}`} role="img" aria-label={label}><path d={path} /></svg>
}
