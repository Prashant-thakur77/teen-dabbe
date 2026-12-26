import type { ReactNode } from 'react'
import './drawers.css'

/** A matchbox. A tap slides its lid up, and the answer lies inside. Opening one closes the one that was open. */
export const Drawer = ({ q, lid, group, children }: { q: string; lid: ReactNode; group: string; children: ReactNode }) => (
  <details name={group}><summary>{lid}<b>{q}</b></summary><p>{children}</p></details>
)
