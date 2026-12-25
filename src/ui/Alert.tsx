import { useEffect, useRef, type ReactNode } from 'react'

/** Something went wrong. It moves into view by itself, because on a phone it may stand below the screen. */
export function Alert({ children }: { children: ReactNode }) {
  const me = useRef<HTMLParagraphElement>(null)
  useEffect(() => void me.current?.scrollIntoView({ block: 'nearest' }), [children])
  return <p ref={me} role="alert" className="alert">{children}</p>
}
