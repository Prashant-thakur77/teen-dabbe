import { toWords } from '../../shared/words.ts'

/** A wave under a word that was lost or added, dots under one that only came out a little differently. */
export function Marked({ line, words, near }: { line: string; words: string[]; near: string[] }) {
  const lost = [...words]
  const close = [...near]
  const taken = (from: string[], word: string) => {
    const at = from.indexOf(word)
    if (at >= 0) from.splice(at, 1)
    return at >= 0
  }
  return line.split(/(\s+)/).map((part, i) => {
    const word = toWords(part)[0] ?? ''
    if (taken(lost, word)) return <mark key={i}>{part}</mark>
    return taken(close, word) ? <mark key={i} className="near">{part}</mark> : part
  })
}
