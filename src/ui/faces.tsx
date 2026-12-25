import { useEffect, useRef } from 'react'
import { FACES, type Face } from '../../shared/types.ts'
import { en } from '../text/en.ts'
import { useText } from '../text/index.tsx'

/** On the English pages each face also carries its Hindi word. */
export const HINDI: Record<Face, string> = { angry: 'गुस्सा', sad: 'उदास', laugh: 'हँसी', whisper: 'चुपके से' }
export const faceWord = (face: Face): string => en.faces[face].toLowerCase()

const SKIN: Record<Face, string> = { angry: '#ff9c8a', sad: '#a9cdfb', laugh: '#ffd95e', whisper: '#eab4dc' }

function Features({ face }: { face: Face }) {
  switch (face) {
    case 'angry':
      return (
        <>
          <path d="M24 34l20 10M77 33L57 44" />
          <path className="dot" d="M36 50v.1M65 50v.1" />
          <path d="M31 73l8-8 7 7 7-7 7 7 8-7" />
        </>
      )
    case 'sad':
      return (
        <>
          <path d="M26 41q8-8 16-7M75 41q-8-8-16-7" />
          <path className="dot" d="M36 50v.1M65 50v.1" />
          <path d="M34 75q16-16 33-1" />
          <path className="tear" d="M70 56q9 12 1 15-9-2-1-15z" />
        </>
      )
    case 'laugh':
      return (
        <>
          <path d="M25 45q9-14 19 0M57 45q9-14 19 0" />
          <path className="mouth" d="M27 57q24 5 47 0-3 26-24 26-20-1-23-26z" />
        </>
      )
    case 'whisper':
      return (
        <>
          <path d="M27 37q8-6 16-3M59 34q8-3 15 3" />
          <path className="dot" d="M40 47v.1M70 47v.1" />
          <path d="M44 68q5-5 9 0-4 6-9 0z" />
          <path className="mouth-dots" d="M62 68h.1M71 66h.1M80 64h.1" />
        </>
      )
  }
}

type Place = { x: number; y: number; width: number; height: number }

/** `place` puts it inside another picture. */
export function FaceIcon({ face, place }: { face: Face; place?: Place }) {
  return (
    <svg viewBox="0 0 100 100" className={place ? 'face-art' : 'face-icon'} aria-hidden="true" {...place}>
      <path className="skin" style={{ fill: SKIN[face] }} d="M50 7c25-2 43 17 43 42 1 26-17 44-43 44C24 94 6 75 7 49 8 24 25 8 50 7z" />
      <Features face={face} />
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
    <div className="faces" role="group" aria-label={label}>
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
          {t === en && <span lang="hi" className="second">{HINDI[face]}</span>}
        </button>
      ))}
    </div>
  )
}
