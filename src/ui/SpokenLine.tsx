import { useEffect, useMemo, useRef, useState } from 'react'
import { langOf, webLang } from '../../shared/languages.ts'
import type { Beat, Lang } from '../../shared/types.ts'
import { written } from '../../shared/words.ts'
import type { Playing } from '../sound.ts'
import { useLang, useLetters } from '../text/index.tsx'
import { useTwoLines } from './useTwoLines.ts'

/** A lit word stays lit this long after it ends, so short gaps do not flicker. */
const LINGER = 0.25

type Props = {
  line: string
  lang?: Lang
  beats?: Beat[] | undefined
  /** The clip that says this line, while it plays. */
  playing: Playing | null
  /** The heading of the step, when the line is the question itself. */
  heading?: boolean
  /** The line stands large, as it was acted, and keeps to two lines. */
  large?: boolean
}

/** A line whose words light up as the voice says them. A word the ear did not find stays unlit. */
export function SpokenLine({ line, lang, beats, playing, heading = false, large = false }: Props) {
  const words = useMemo(() => written(line), [line])
  const now = useWord(playing, beats)
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null)
  useTwoLines(ref, line, large)
  const page = useLang()
  const letters = useLetters(line, lang ?? page)

  const Tag = heading ? 'h1' : 'p'
  return (
    <Tag ref={ref} {...(heading ? { id: 'step' } : {})} lang={webLang(langOf(line, lang ?? page))} {...(letters ? { style: { fontFamily: `'Anek', 'Anek Story', 'Anek Ask', '${letters}', 'Baloo 2 Variable', 'Anek Wait', system-ui, sans-serif` } } : {})}>
      {words.flatMap((w, i) => [i > 0 && ' ', <span key={i} className={i === now ? 'word said-now' : 'word'}>{w}</span>])}
    </Tag>
  )
}

/** The place in the line of the word that is said at this moment, or -1. */
export function useWord(playing: Playing | null, beats: Beat[] | undefined): number {
  const [now, setNow] = useState(-1)
  useEffect(() => {
    if (!playing || !beats) return
    let frame = 0
    const look = () => {
      // A clip that was just cut off must not light its last word here.
      if (playing.over()) return setNow(-1)
      setNow(wordAt(beats, playing.seconds()))
      frame = requestAnimationFrame(look)
    }
    look()
    return () => {
      cancelAnimationFrame(frame)
      setNow(-1)
    }
  }, [playing, beats])
  return now
}

export function wordAt(beats: Beat[], seconds: number): number {
  let at = -1
  beats.forEach((b, i) => {
    if (b && b[0] <= seconds && seconds <= b[1] + LINGER) at = i
  })
  return at
}
