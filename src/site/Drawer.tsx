import type { ReactNode } from 'react'
import './drawers.css'

/** A small box. A tap slides the answer out, and closes the one that was open. */
export const Drawer = ({ q, group, children }: { q: string; group: string; children: ReactNode }) => (
  <details name={group}><summary>{q}</summary><p>{children}</p></details>
)
