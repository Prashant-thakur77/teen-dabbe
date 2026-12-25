import { useEffect, useRef } from 'react'
import { FACES, type Face } from '../../shared/types.ts'
import { en } from '../text/en.ts'
import { useText } from '../text/index.tsx'
import { FEATURES, HEAD, SKIN } from './faceArt.ts'

/** On the English pages each face also carries its Hindi word. */
export const HINDI: Record<Face, string> = { angry: 'गुस्सा', sad: 'उदास', laugh: 'हँसी', whisper: 'फुसफुसाहट' }
export const faceWord = (face: Face): string => en.faces[face].toLowerCase()

type Place = { x: number; y: number; width: number; height: number }

/** `place` puts it inside another picture. */
export function FaceIcon({ face, place }: { face: Face; place?: Place }) {
  return (
    <svg viewBox="0 0 100 100" className={place ? 'face-art' : 'face-icon'} aria-hidden="true" {...place}>
      <path className="skin" style={{ fill: SKIN[face] }} d={HEAD} />
      {FEATURES[face].map(({ d, kind }) => <path key={d} className={kind} d={d} />)}
    </svg>
  )
}

/** The picker that opened last has the keys, so two on one page never answer together. */
let hasKeys: symbol | null = null

type Props = {
  onPick(face: Face): void
  locked?: boolean
  chosen?: Face | null
  /** After a guess: the face she picked. */
  meant?: Face | null
  only?: readonly Face[]
  /** Off when another picker on the page uses the keys. */
  keys?: boolean
  label: string
}

/** The four faces. Keys 1 to 4 pick them too. */
export function FacePicker({ onPick, locked = false, chosen = null, meant = null, only = FACES, keys = true, label }: Props) {
  const t = useText()
  const me = useRef(Symbol())
  useEffect(() => {
    if (!locked && keys) hasKeys = me.current
  }, [locked, keys])
  useEffect(() => {
    if (locked || !keys) return
    const press = (e: KeyboardEvent) => {
      if (hasKeys !== me.current || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return
      const face = FACES[Number(e.key) - 1]
      if (face && only.includes(face)) onPick(face)
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [locked, keys, onPick, only])

  return (
    <div className="faces-room"><div className="faces" role="group" aria-label={label}>
      {only.map((face) => (
        <button
          key={face}
          type="button"
          className={`face${chosen === face ? ' chosen' : ''}${meant === face ? ' meant' : ''}`}
          aria-pressed={chosen === face}
          disabled={locked}
          onClick={() => onPick(face)}
        >
          <FaceIcon face={face} />
          <span>{t.faces[face]}</span>
          {t === en && <span lang="hi" className="second print">{HINDI[face]}</span>}
        </button>
      ))}
    </div></div>
  )
}
