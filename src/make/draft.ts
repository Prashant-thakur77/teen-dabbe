import { langOf } from '../../shared/languages.ts'
import type { Actor } from '../../shared/figures.ts'
import type { Names } from '../../shared/names.ts'
import { isFace, isLang, isVoice, type Asked, type Drawing, type Face, type Lang, type Plays, type Point, type Sound, type Stroke, type Take, type Trace, type VoiceId } from '../../shared/types.ts'

export type Step = 'draw' | 'touch' | 'say' | 'face' | 'hear' | 'done'
/** Hunkara's question, and the lines it is about. */
export type Question = Asked & { about: string; trace: Trace[] }
export type Box = {
  step: Step
  strokes: Stroke[]
  /** A cut-out from the paper sheet, under the strokes. */
  image?: string | undefined
  mouth?: Point | undefined
  voice: VoiceId
  line: string
  /** The language of the line. Set with it, so picking another language later does not change it. */
  lang?: Lang | undefined
  spoken: boolean
  /** Her recording. Kept in this page's memory only. */
  own: Sound | null
  face: Face | null
  take: Take | null
  /** Shows the server that this take was really made, when it did not land. */
  proof?: string | undefined
  trace: Trace[]
  plays: Plays
  /** How often "Not like that" asked for another take. */
  tries: number
  /** Asked while this box was still bare. */
  asked?: Question | undefined
}
/** Whom the comic is for. Stays in this browser. */
export type About = {
  to?: Lang
  names?: Names
  /** A grandparent is making one back: a grown-up speaks here, and a child opens the link. */
  back?: boolean
  /** Its link is made, so the next comic may take its place. */
  sent?: boolean
  /** The comic behind that link. Deleting it takes this draft along. */
  link?: string
  /** The comic this one carries on from: its lines, for Hunkara, and its last drawing. */
  before?: { id: string; lines: StoryLine[]; last: Drawing; cast?: Actor[] }
}
export type StoryLine = { line: string; face: Face | null }
export type Draft = { lang: Lang; boxes: Box[]; at: number; about: About }

const KEY = 'td.draft.v1'

export const drawingOf = ({ strokes, image }: Box): Drawing => ({ strokes, ...(image ? { image } : {}) })
/** The feeling of a box that has been performed. Until then there is none to show. */
export const feltIn = (b: Box): Face | null => ((b.step === 'hear' || b.step === 'done') && b.plays === 'performed' && b.take ? b.face : null)
export const hasInk = (b: Box): boolean => b.strokes.length > 0 || !!b.image

export const emptyBox = (): Box => ({
  step: 'draw', strokes: [], image: undefined, mouth: undefined, voice: 'raja', line: '', lang: undefined, spoken: false, own: null, face: null, take: null, trace: [], plays: 'silent', tries: 0,
})

const threeBare = (): Box[] => [emptyBox(), emptyBox(), emptyBox()]

export function loadDraft(): Draft {
  const fresh: Draft = { lang: 'hi-IN', boxes: threeBare(), at: 0, about: {} }
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null
    if (!d || !isLang(d.lang) || d.boxes.length !== 3) return fresh
    const boxes = d.boxes.map((b) => revive(b, d.lang))
    const open = boxes.findIndex((b) => b.step !== 'done')
    return { lang: d.lang, boxes, at: open < 0 ? 3 : Math.min(d.at, open), about: d.about ?? {} }
  } catch {
    return fresh
  }
}

/** A stored box, brought back to a step that still makes sense. */
function revive(b: Partial<Box>, picked: Lang): Box {
  const box: Box = { ...emptyBox(), ...b, own: null }
  if (!isVoice(box.voice) || (box.face && !isFace(box.face)) || !Array.isArray(box.strokes)) return emptyBox()
  if (box.line && !isLang(box.lang)) box.lang = box.take?.lang ?? langOf(box.line, picked)
  // A box that played a recording has lost it, so it goes back to its words.
  if (box.plays === 'own') return { ...box, step: 'say', plays: 'silent' }
  if (!box.take && (box.step === 'hear' || (box.step === 'done' && box.plays === 'performed'))) return { ...box, step: box.line ? 'face' : 'say' }
  return box
}

/** Saves everything but her recording. When the browser is full, the sounds are left out too. */
export function saveDraft(d: Draft): void {
  const boxes = d.boxes.map((b) => ({ ...b, own: null }))
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, boxes }))
  } catch {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...d, boxes: boxes.map((b) => ({ ...b, take: null, asked: undefined })) }))
    } catch {
      // No room at all. The comic still works until the page is closed.
    }
  }
}

/** The next comic of the same two people. A comic somebody is still drawing stays. */
export function startNext(lang: Lang, about: About): void {
  const kept = loadDraft()
  if (!kept.about.sent && kept.boxes.some(hasInk)) return
  saveDraft({ lang, boxes: threeBare(), at: 0, about })
}

/** Puts a drawing from another page into box one. A comic somebody is still drawing stays as it is, and the answer is no. */
export function beginWith(strokes: Stroke[]): boolean {
  const kept = loadDraft()
  if (!kept.about.sent && kept.boxes.some(hasInk)) return false
  saveDraft({ lang: kept.lang, boxes: [{ ...emptyBox(), strokes }, emptyBox(), emptyBox()], at: 0, about: {} })
  return true
}

export const clearDraft = (): void => localStorage.removeItem(KEY)
/** A deleted comic leaves nothing here either, unless somebody has gone on drawing in it since. */
export function clearDraftOf(link: string): void {
  const draft = loadDraft()
  const { before, ...about } = draft.about
  if (about.sent && about.link === link) clearDraft()
  else if (before?.id === link) saveDraft({ ...draft, about })
  if (localStorage.getItem(FOUR)?.includes(link)) clearFour()
}

const FOUR = 'td.four.v1'

/** Grandfather's unsent box. One at a time, and gone once it is sent. */
export function loadFour(id: string, lang: Lang): Box | null {
  try {
    const kept = JSON.parse(localStorage.getItem(FOUR) ?? 'null') as { id: string; box: Partial<Box> } | null
    return kept?.id === id ? revive(kept.box, lang) : null
  } catch {
    return null
  }
}
export function saveFour(id: string, box: Box): void {
  for (const kept of [{ ...box, own: null }, { ...box, own: null, take: null, asked: undefined }]) {
    try {
      return localStorage.setItem(FOUR, JSON.stringify({ id, box: kept }))
    } catch {
      // Tries once more without the sound. After that it lives until the page is closed.
    }
  }
}
export const clearFour = (): void => localStorage.removeItem(FOUR)
