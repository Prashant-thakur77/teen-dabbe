import { scan, type Cut, type NoSheet, type Picture } from './scan.ts'

/** Runs beside the page, so nothing freezes while a big photo is read. */
export type Scanned = { cuts: Cut[] } | { none: NoSheet }

addEventListener('message', (e: MessageEvent<Picture>) => {
  const found = scan(e.data)
  postMessage((typeof found === 'string' ? { none: found } : { cuts: found }) satisfies Scanned)
})
