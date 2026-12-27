import { figureAt } from '../../shared/figures.ts'
import { bothNames, type Names } from '../../shared/names.ts'
import { pose } from '../../shared/motion.ts'
import type { Face } from '../../shared/types.ts'
import { written } from '../../shared/words.ts'
import { MARGIN, paint, prepare, type Scene } from '../stage/crayon.ts'
import { inFeeling } from '../stage/inFeeling.ts'
import { FEATURES, HEAD, SKIN } from '../ui/faceArt.ts'
import { drawnAt, FACE_AFTER, litAt, rows, type FilmBox, type Plan } from './plan.ts'

export const WIDE = 720
export const HIGH = 1280
const PAPER = 600
const TOP = 250
const STEPS = 9
const INK = '#25222e'
const MANGO = '#ffc22e'
const WHITE = '#fffdf6'
const SOFT = '#5b4a20'

export type Words = { aiVoice: string; own: string; picked: string; heard: string }
type G = CanvasRenderingContext2D

const canvas = (size: number): [HTMLCanvasElement, G] => {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')!]
}

/** The page's paper: four corners, no two alike. */
function paper(g: G, x: number, y: number, size: number, dashed = false): void {
  const k = size / 600
  const [w, e] = [x + size, y + size]
  g.beginPath()
  g.moveTo(x + 42 * k, y)
  g.lineTo(w - 34 * k, y)
  g.quadraticCurveTo(w, y, w, y + 46 * k)
  g.lineTo(w, e - 30 * k)
  g.quadraticCurveTo(w, e, w - 50 * k, e)
  g.lineTo(x + 30 * k, e)
  g.quadraticCurveTo(x, e, x, e - 44 * k)
  g.lineTo(x, y + 32 * k)
  g.quadraticCurveTo(x, y, x + 42 * k, y)
  g.closePath()
  if (!dashed) {
    g.fillStyle = WHITE
    g.fill()
  }
  g.strokeStyle = INK
  g.lineWidth = 5
  g.stroke()
}

function face(g: G, which: Face, x: number, y: number, size: number): void {
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = INK
  g.lineWidth = 5
  const head = new Path2D(HEAD)
  g.fillStyle = SKIN[which]
  g.fill(head)
  g.stroke(head)
  for (const { d, kind } of FEATURES[which]) {
    const line = new Path2D(d)
    g.lineWidth = kind === 'dot' ? 11 : kind === 'tear' ? 3 : kind === 'mouth-dots' ? 6 : 5
    if (kind === 'mouth' || kind === 'tear') {
      g.fillStyle = kind === 'mouth' ? '#d9301f' : '#2467d6'
      g.fill(line)
    }
    g.stroke(line)
  }
  g.restore()
}

/** One line of text, made smaller until it fits. */
function say(g: G, text: string, y: number, size: number, letters: string, weight = 700, colour = INK, x = WIDE / 2, room = WIDE - 90): void {
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = colour
  let px = size
  do g.font = `${weight} ${px}px ${letters}`
  while (g.measureText(text).width > room && (px -= 2) > 14)
  g.fillText(text, x, y)
}

/** The biggest letters that fit in one row, or else in two or three rows of about the same length. */
function lineUp(g: G, words: string[], letters: string) {
  const at = (px: number, room = WIDE - 80) => {
    g.font = `600 ${px}px ${letters}`
    return { px, ...rows(words, room, px * 0.3, (w) => g.measureText(w).width) }
  }
  for (let px = 64; px >= 50; px -= 2) if (at(px).count === 1) return at(px)
  let px = 60
  while (at(px).count > 3 && px > 30) px -= 4
  let best = at(px)
  for (let room = WIDE - 100; room > 200; room -= 20) {
    const next = at(px, room)
    if (next.count > best.count) break
    best = next
  }
  return best
}

type Ready = { box: FilmBox; whole: Scene; /** The same drawing once its feeling is out. */ felt: Scene; words: string[]; level(seconds: number): number; members: number[] }

const upTo = ({ box, members }: Pick<Ready, 'box' | 'members'>, count: number): Promise<Scene> =>
  prepare({ ...box.drawing, strokes: box.drawing.strokes.slice(0, count) }, members.filter((i) => i < count), box.mouth, PAPER)

/** The marks of a feeling belong to the figure that speaks. */
async function feltScene(box: FilmBox, face: Face): Promise<Scene> {
  const { drawing, mouth, marks = 0 } = await inFeeling(box.drawing, box.mouth, face)
  const hers = drawing.strokes.length - marks
  const every = drawing.strokes.map((_, i) => i)
  return prepare(drawing, mouth && hers ? [...figureAt(drawing.strokes.slice(0, hers), mouth, 1500), ...every.slice(hers)] : every, mouth, PAPER)
}

/** What the frames need, made once. The half-drawn stages come one at a time, so a small phone has room for them. */
export async function ready(boxes: (FilmBox & { level(seconds: number): number })[]): Promise<Ready[]> {
  const all: Ready[] = []
  for (const box of boxes) {
    const { strokes } = box.drawing
    const members = box.mouth && strokes.length ? figureAt(strokes, box.mouth, 1500) : strokes.map((_, i) => i)
    const whole = await upTo({ box, members }, strokes.length)
    all.push({ box, members, whole, felt: box.face ? await feltScene(box, box.face) : whole, words: box.line ? written(box.line) : [], level: box.level })
  }
  return all
}

export type Look = { letters: string; names?: Names | undefined; words: Words }

/** Draws the film at one moment. The same moment always gives the same picture. */
export function painter(g: G, all: Ready[], plan: Plan, look: Look): (t: number) => Promise<void> {
  const edge = Math.round(PAPER * MARGIN)
  const [stage, s] = canvas(PAPER + 2 * edge)
  const { letters, names, words } = look
  const title = names ? bothNames(names) : ''

  /** A drawing with its figure, at any size. */
  const figure = (scene: Scene, x: number, y: number, size: number, seconds: number, level: number, who: Face | null) => {
    paint(s, scene, pose(who, level, seconds), PAPER, seconds, level, who, false)
    const k = size / PAPER
    g.drawImage(stage, x - edge * k, y - edge * k, stage.width * k, stage.height * k)
  }

  let stageNow: { of: Ready; count: number; scene: Scene } | undefined
  /** The drawing as far as it has come. */
  const soFar = async (r: Ready, drawn: number): Promise<Scene> => {
    const { length } = r.box.drawing.strokes
    const stages = Math.min(STEPS, length)
    const count = Math.ceil((length * Math.ceil(drawn * stages)) / (stages || 1))
    if (count >= length) return r.whole
    if (stageNow?.of !== r || stageNow.count !== count) stageNow = { of: r, count, scene: await upTo(r, count) }
    return stageNow.scene
  }

  /** The first frame is what a messenger shows before anyone presses play, so all the drawings are on it. */
  const opening = (t: number) => {
    const size = 200
    const gap = 22
    const three = all.slice(0, 3)
    const left = (WIDE - three.length * size - (three.length - 1) * gap) / 2
    three.forEach((r, i) => {
      const hop = Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - 0.2 - 0.32 * i) / 0.32)) * Math.PI)) * 26
      const x = left + i * (size + gap)
      paper(g, x, 440 - hop, size)
      figure(r.whole, x, 440 - hop, size, t, 0, null)
    })
    say(g, title || 'Teen Dabbe', 750, 76, letters, 800)
    if (title) say(g, 'Teen Dabbe', 840, 34, letters, 600, SOFT)
  }

  const performing = async (n: number, t: number) => {
    const r = all[n]!
    const cue = plan.cues[n]!
    const x = (WIDE - PAPER) / 2
    paper(g, x, TOP, PAPER)
    const since = t - cue.voice
    const talking = since >= 0 && since < r.box.seconds
    const drawn = drawnAt(cue, t)
    // The feeling shows itself only after the voice, so whoever watches can guess it first.
    const shown = since - r.box.seconds - FACE_AFTER
    if (drawn > 0) figure(shown > 0 ? r.felt : await soFar(r, drawn), x, TOP, PAPER, t - cue.from, talking ? r.level(since) : 0, talking ? r.box.face : null)
    if (title) say(g, title, 130, 48, letters, 700)
    all.forEach((_, i) => {
      g.beginPath()
      g.arc(WIDE / 2 + (i - (all.length - 1) / 2) * 34, 198, i === n ? 9 : 6, 0, Math.PI * 2)
      g.fillStyle = i <= n ? INK : '#c98f0a'
      g.fill()
    })
    if (r.box.face && shown > 0) {
      const grown = 150 * Math.min(1, 0.4 + shown * 4)
      face(g, r.box.face, x + PAPER - 60 - grown / 2, TOP + PAPER - 50 - grown / 2, grown)
    }
    // The words come with the voice. Before that the drawing has the screen to itself.
    if (r.words.length && since > -0.25) {
      const lit = litAt(r.box, cue, t)
      const { px, placed, count } = lineUp(g, r.words, letters)
      const step = px * 1.42
      const first = TOP + PAPER + 150 - ((count - 1) * step) / 2
      g.font = `600 ${px}px ${letters}`
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      for (const w of placed) {
        const y = first + w.row * step
        if (w.n === lit) {
          g.fillStyle = WHITE
          g.beginPath()
          g.roundRect(WIDE / 2 + w.x - px * 0.16, y - step / 2 - 2, w.wide + px * 0.32, step - 6, px * 0.26)
          g.fill()
        }
        g.fillStyle = INK
        g.fillText(w.word, WIDE / 2 + w.x, y)
      }
    }
    if (r.box.seconds) say(g, r.box.face ? words.aiVoice : words.own, HIGH - 70, 26, letters, 500, SOFT)
  }

  const ending = (t: number) => {
    const size = 280
    const gap = 40
    const left = (WIDE - 2 * size - gap) / 2
    const four = all.length > 3
    say(g, title || 'Teen Dabbe', 84, 56, letters, 800)
    all.forEach((r, i) => {
      const x = i === 2 && !four ? (WIDE - size) / 2 : left + (i % 2) * (size + gap)
      const y = 150 + Math.floor(i / 2) * 500
      paper(g, x, y, size)
      figure(r.felt, x, y, size, t, 0, null)
      const { face: meant, heard } = r.box
      if (!meant) return
      const [from, to] = [names?.from || words.picked, names?.to || words.heard]
      const pair: [Face, string][] = [[meant, i === 3 ? names?.to || words.picked : from], ...(heard ? [[heard, i === 3 ? names?.from || words.heard : to] as [Face, string]] : [])]
      pair.forEach(([f, who], j) => {
        const mid = pair.length === 1 ? x + size / 2 : x + size * (0.25 + 0.5 * j)
        face(g, f, mid - 40, y + size + 22, 80)
        say(g, who, y + size + 132, 28, letters, 600, INK, mid, size / 2 - 8)
      })
    })
    if (title) say(g, 'Teen Dabbe', HIGH - 110, 34, letters, 800)
    say(g, words.aiVoice, HIGH - 62, 24, letters, 500, SOFT)
  }

  return async (t) => {
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = MANGO
    g.fillRect(0, 0, WIDE, HIGH)
    if (t < plan.title) return opening(t)
    if (t >= plan.end) return ending(t - plan.end)
    return performing(Math.max(0, plan.cues.findIndex((c) => t < c.to)), t)
  }
}
