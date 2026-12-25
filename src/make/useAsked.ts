import { useEffect, useRef } from 'react'
import type { Face, Lang } from '../../shared/types.ts'
import { api } from '../api.ts'
import { hasInk, type Box, type Question } from './draft.ts'

type Line = { line: string; face: Face | null }

/** Gets one question for each set of lines. A failure is silent, because the page has a question of its own. */
export function useQuestion(story: Line[] | null, lang: Lang, last: boolean, have: string | undefined, onAsked: (q: Question) => void): void {
  const tried = useRef(new Set<string>())
  const tell = useRef(onAsked)
  tell.current = onAsked
  const about = story?.length ? JSON.stringify([lang, ...story]) : ''
  useEffect(() => {
    if (!about || about === have || tried.current.has(about)) return
    tried.current.add(about)
    const [, ...lines] = JSON.parse(about) as [Lang, ...Line[]]
    api.ask(lines, lang, last).then(({ asked, trace }) => asked && tell.current({ ...asked, about, trace }), () => {})
  }, [about, have, lang, last])
}

/** For the first bare box, as soon as the one before it has been performed. */
export function useAsked(boxes: Box[], lang: Lang, onAsked: (n: number, q: Question) => void): void {
  const n = boxes.findIndex((b) => !hasInk(b))
  const before = boxes[n - 1]
  const ready = !!before && (before.step === 'done' || (before.step === 'hear' && !!before.take))
  const story = ready ? boxes.slice(0, n).flatMap((b) => (b.line && (b.take || b.plays === 'own') ? [{ line: b.line, face: b.face }] : [])) : null
  useQuestion(story, lang, n === 2, boxes[n]?.asked?.about, (q) => onAsked(n, q))
}
