import { useEffect } from 'react'
import { api } from '../api.ts'

const LOOK_AGAIN = 5000

/** Looks again on its own while somebody waits, so nobody has to reload. */
export function useNews(id: string, version: number, waiting: boolean, reload: () => Promise<void>): void {
  useEffect(() => {
    if (!waiting) return
    const timer = setInterval(() => {
      if (document.hidden) return
      api.comicState(id).then((s) => {
        if (s.version !== version) void reload()
      }, () => {})
    }, LOOK_AGAIN)
    return () => clearInterval(timer)
  }, [id, version, waiting, reload])
}
