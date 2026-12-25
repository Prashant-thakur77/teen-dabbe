import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

/** A link as a code for a phone's camera. */
export function Qr({ url, label }: { url: string; label: string }) {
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
