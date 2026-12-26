import { useEffect, useRef } from 'react'
import { withoutHmm } from '../../shared/question.ts'
import type { Lang } from '../../shared/types.ts'
import { api } from '../api.ts'
import { hasInk, type Box, type Question, type StoryLine } from './draft.ts'

/** Gets one question for each set of lines. A failure is silent, because the page has a question of its own. */
export function useQuestion(story: StoryLine[] | null, lang: Lang, last: boolean, have: string | undefined, onAsked: (q: Question) => void, before: string[] = []): void {
  /** `null` while it is on its way, and for good when there is none. */
  const tried = useRef(new Map<string, Question | null>())
  const about = story?.length ? JSON.stringify([lang, ...story]) : ''
  const now = useRef({ about, before, tell: onAsked })
  now.current = { about, before, tell: onAsked }
  useEffect(() => {
    if (!about || about === have) return
    const got = tried.current.get(about)
    if (got) now.current.tell(got)
    if (got !== undefined) return
    tried.current.set(about, null)
    const [, ...lines] = JSON.parse(about) as [Lang, ...StoryLine[]]
    api.ask(lines, lang, last, now.current.before).then(({ asked, trace }) => {
      if (!asked) return
      const question = { ...asked, about, trace }
      tried.current.set(about, question)
      // She may be a box further by now. A question about box one does not belong there.
      if (now.current.about === about) now.current.tell(question)
    }, () => {})
  }, [about, have, lang, last])
}

/** For the first bare box, as soon as the one before it has been performed. A comic that carries on has lines from the start. */
export function useAsked(boxes: Box[], earlier: StoryLine[], lang: Lang, onAsked: (n: number, q: Question) => void): void {
  const n = boxes.findIndex((b) => !hasInk(b))
  const before = boxes[n - 1]
  const ready = n === 0 ? earlier.length > 0 : !!before && (before.step === 'done' || (before.step === 'hear' && !!before.take))
  const story = ready ? [...earlier, ...boxes.slice(0, n).flatMap((b) => (b.line && (b.take || b.plays === 'own') ? [{ line: b.line, face: b.face }] : []))] : null
  useQuestion(story, lang, n === 2, boxes[n]?.asked?.about, (q) => onAsked(n, q), boxes.slice(0, Math.max(n, 0)).flatMap((b) => (b.asked?.lang === lang ? [withoutHmm(b.asked.line, lang)] : [])))
}
