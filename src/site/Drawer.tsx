import type { ReactNode } from 'react'
import './drawers.css'

/** A small box. A tap slides the answer out, and closes the one that was open. */
export const Drawer = ({ q, group, open, children }: { q: string; group: string; open?: boolean; children: ReactNode }) => (
  <details name={group} open={open}><summary>{q}</summary><p>{children}</p></details>
)
