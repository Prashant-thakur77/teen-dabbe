import { KINGS } from '../../shared/poses.ts'
import { LANGUAGES } from '../../shared/languages.ts'
import { ROUNDS, verdict, type Round } from '../../shared/play.ts'
import type { Face } from '../../shared/types.ts'
import { box, disc, grass, rays } from '../print/ink.ts'
import { prepare } from '../stage/crayon.ts'
import { drawFace } from '../ui/faceCanvas.ts'
import { asPng } from '../ui/giveFile.ts'

const [W, H] = [1080, 1350]
const NAVY = '#0b1457'
const CREAM = '#fff6d8'
const LETTERS = `'Anek', 'Anek Story', 'Anek Ask', 'Baloo 2 Variable', system-ui, sans-serif`

/** One round of the ear game as a printed label, for sending on. */
export async function resultCard(rounds: readonly Round[], guesses: readonly Face[]): Promise<File> {
  const own = rounds.map((r) => LANGUAGES[r.line.lang].own)
  await Promise.all([document.fonts.load(`800 60px 'Anek'`, 'A'), ...own.flatMap((o) => ['Anek Story', 'Anek Ask'].map((f) => document.fonts.load(`700 30px '${f}'`, o)))]).catch(() => {})
  const right = rounds.filter((r, i) => guesses[i] === r.face).length
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [W, H]
  const g = c.getContext('2d')!
  const fill = (d: string, colour: string) => { g.fillStyle = colour; g.fill(new Path2D(d)) }
  const say = (text: string, x: number, y: number, px: number, colour: string, weight = 800, room = W - 150) => {
    g.fillStyle = colour
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    do g.font = `${weight} ${px}px ${LETTERS}`
    while (g.measureText(text).width > room && (px -= 2) > 16)
    g.fillText(text, x, y)
  }

  fill(`M0 0h${W}v${H}H0z`, CREAM)
  g.save()
  g.clip(new Path2D(box(44, 44, W - 88, H - 88, 2, 8, 6)))
  fill(`M0 0h${W}v${H}H0z`, '#ffb000')
  fill(rays(W / 2, 500, 1100, 34, 17), '#ffd05a')
  fill(disc(W / 2, 520, 300), '#fff6c9')
  const king = KINGS.laugh
  const scene = await prepare(king.drawing, king.drawing.strokes.map((_, i) => i), king.mouth, 660, true)
  for (const sheet of [scene.body, scene.figure[0]]) if (sheet) g.drawImage(sheet, (W - 660) / 2, 195)
  fill(`M0 0h${W}v196H0z`, NAVY)
  fill(`M0 822h${W}v${H}H0z${grass(44, W - 44, 828, 34, 44)}`, NAVY)
  g.restore()
  say('Do you need the words?', W / 2, 148, 84, '#fff27a')
  say(`${right} of ${ROUNDS}`, W / 2, 962, 132, CREAM)
  say(verdict(right).replace(' Go again?', ''), W / 2, 1018, 36, CREAM, 550)
  rounds.forEach((r, i) => {
    const [x, y] = [132 + (i % 5) * 204, 1044 + Math.floor(i / 5) * 108]
    const hit = guesses[i] === r.face
    g.globalAlpha = hit ? 1 : 0.42
    drawFace(g, r.face, x - 32, y, 64)
    g.globalAlpha = 1
    say(own[i]!, x, y + 94, 27, hit ? CREAM : '#8d93c4', 650, 190)
  })
  say(`${location.host}/play`, W / 2, H - 62, 30, '#fff27a', 650)
  g.strokeStyle = NAVY
  g.lineWidth = 9
  g.stroke(new Path2D(box(44, 44, W - 88, H - 88, 2, 8, 6)))
  g.lineWidth = 14
  g.stroke(new Path2D(box(18, 18, W - 36, H - 36, 2.6, 4, 12)))
  return asPng(c, 'teen-dabbe-ears.png')
}
