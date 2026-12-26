import { useCallback, useEffect, useRef, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import { HMM } from '../../shared/question.ts'
import type { Asked, Lang } from '../../shared/types.ts'
import { isQuiet, loadClip, wake, type Playing } from '../sound.ts'
import { useText } from '../text/index.tsx'
import { useAloud } from './Ask.tsx'
import { Icon } from './icons.tsx'
import { SpokenLine } from './SpokenLine.tsx'

const LOOK = 350
/** After this the child has moved on, and a voice would only disturb. */
const PATIENCE = 9000

/** All ears. No feeling, so nobody takes it for one of the four faces. */
const Listener = () => (
  <svg viewBox="-14 0 128 104" className="listener" aria-hidden="true">
    <path className="ear" d="M16 38C-8 16-18 62 16 66M84 38c24-22 34 24 0 28" />
    <path className="skin" d="M50 12c24-2 39 14 39 37 1 24-15 41-39 41C26 91 10 74 11 50 12 27 27 13 50 12z" />
    <path d="M2 45c-4 4-3 9 3 12M98 45c4 4 3 9-3 12M32 31q7-7 14-1M61 30q7-6 13 1" />
    <path className="dot" d="M41 45v.1M69 45v.1" />
    <path d="M40 65q15 14 29 0" />
  </svg>
)

/** She listens while she draws: a nod and a hum for every line, and never a sound. */
export function Nods({ to, lang }: { to: number; lang: Lang }) {
  return <div key={to} className="nods" aria-hidden="true"><b lang={webLang(lang)}>{HMM[lang]}</b><Listener /></div>
}

/** Hunkara's question about her story. Read out once, if the page may make a sound and nothing else is playing. */
export function Hunkara({ asked, aloud }: { asked: Asked; /** Off once she has begun. */ aloud: boolean }) {
  const t = useText()
  const on = useAloud()
  const [playing, setPlaying] = useState<Playing | null>(null)
  const mine = useRef<Playing | null>(null)
  const said = useRef(false)

  const say = useCallback(async (byItself: boolean) => {
    const clip = await loadClip(asked.clip).catch(() => null)
    if (!clip || (byItself && !isQuiet())) return
    said.current = true
    const now = clip.play()
    mine.current = now
    setPlaying(now)
    await now.done
    setPlaying((p) => (p === now ? null : p))
  }, [asked])

  useEffect(() => {
    if (!on || !aloud || said.current) return
    const until = Date.now() + PATIENCE
    const look = setInterval(() => {
      if (said.current || Date.now() > until) clearInterval(look)
      else if (isQuiet()) void say(true)
    }, LOOK)
    return () => clearInterval(look)
  }, [on, aloud, say])
  useEffect(() => () => mine.current?.stop(), [])

  return (
    <div className="hunkara">
      <Listener />
      <div className="bubble">
        <SpokenLine line={asked.line} lang={asked.lang} beats={asked.beats} playing={playing} heading />
        <button type="button" className={`say${playing ? ' on' : ''}`} aria-label={`${t.hearThis}: ${asked.line}`} onClick={() => { wake(); void say(false) }}><Icon name="voice" /></button>
      </div>
      <p className="hint">{t.onlyAsks}</p>
    </div>
  )
}
