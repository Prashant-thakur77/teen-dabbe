import { isFace, isLang, isVoice, type Drawing, type Face, type Lang, type Plays, type Point, type Sound, type Stroke, type Take, type Trace, type VoiceId } from '../../shared/types.ts'

export type Step = 'draw' | 'touch' | 'say' | 'face' | 'hear' | 'done'
export type Box = {
  step: Step
  strokes: Stroke[]
  /** A cut-out from the paper sheet, under the strokes. */
  image?: string | undefined
  mouth?: Point | undefined
  voice: VoiceId
  line: string
  spoken: boolean
  /** Her recording. Kept in this page's memory only. */
  own: Sound | null
  face: Face | null
  take: Take | null
  trace: Trace[]
  plays: Plays
  /** How often "Not like that" asked for another take. */
  tries: number
}
export type Draft = { lang: Lang; boxes: Box[]; at: number }

const KEY = 'td.draft.v1'

export const drawingOf = ({ strokes, image }: Box): Drawing => ({ strokes, ...(image ? { image } : {}) })
export const hasInk = (b: Box): boolean => b.strokes.length > 0 || !!b.image

export const emptyBox = (): Box => ({
  step: 'draw', strokes: [], image: undefined, mouth: undefined, voice: 'raja', line: '', spoken: false, own: null, face: null, take: null, trace: [], plays: 'silent', tries: 0,
})

export function loadDraft(): Draft {
  const fresh: Draft = { lang: 'hi-IN', boxes: [emptyBox(), emptyBox(), emptyBox()], at: 0 }
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null
    if (!d || !isLang(d.lang) || d.boxes.length !== 3) return fresh
    const boxes = d.boxes.map((b): Box => {
      const box = { ...emptyBox(), ...b, own: null }
      if (!isVoice(box.voice) || (box.face && !isFace(box.face)) || !Array.isArray(box.strokes)) return emptyBox()
      // A box that played a recording has lost it, so it goes back to its words.
      if (box.plays === 'own') return { ...box, step: 'say', plays: 'silent' }
      if (!box.take && (box.step === 'hear' || (box.step === 'done' && box.plays === 'performed'))) return { ...box, step: box.line ? 'face' : 'say' }
      return box
    })
    const open = boxes.findIndex((b) => b.step !== 'done')
    return { lang: d.lang, boxes, at: open < 0 ? 3 : Math.min(d.at, open) }
  } catch {
    return fresh
  }
}

/** Saves everything but her recording. When the browser is full, the sounds are left out too. */
export function saveDraft(d: Draft): void {
  const boxes = d.boxes.map((b) => ({ ...b, own: null }))
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, boxes }))
  } catch {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...d, boxes: boxes.map((b) => ({ ...b, take: null })) }))
    } catch {
      // No room at all. The comic still works until the page is closed.
    }
  }
}

export const clearDraft = (): void => localStorage.removeItem(KEY)
