import { LABELS } from '../../shared/label.ts'
import type { Face } from '../../shared/types.ts'
import { FaceIcon } from '../ui/faces.tsx'
import { BOXES, HERS } from './words.ts'

type Name = { en: string; hi: string; ta: string }

/** The foot of the label: who it is, in three scripts, and how many boxes are open. */
export function Band({ at = BOXES.length, who = LABELS[BOXES[at]!.figure], heard, over = false }: { at?: number; who?: Name; heard: (Face | null)[]; over?: boolean }) {
  return (
    <>
      <p className="who print"><b>{who.en}</b> <b lang="hi">{who.hi}</b> <b lang="ta">{who.ta}</b></p>
      <ol className="progress" aria-label="Her three boxes, and one from her grandfather">
        {BOXES.map((b, i) => {
          const done = over || i < at || !!heard[i]
          return (
            <li key={b.id} className={`${i === at && !over ? 'on' : ''}${done ? ' done' : ''}${i === HERS ? ' his' : ''}`} aria-current={i === at && !over ? 'step' : undefined}>
              {heard[i] ? <FaceIcon face={b.face} /> : <b>{i + 1}</b>}
              {i === HERS && <span>His box</span>}
            </li>
          )
        })}
      </ol>
    </>
  )
}
