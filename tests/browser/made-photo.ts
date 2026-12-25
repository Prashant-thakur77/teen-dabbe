import type { Browser, Page } from '@playwright/test'
import { ROWS } from '../../shared/sheet.ts'
import { FACES, type Face, type Stroke } from '../../shared/types.ts'
import { CRAYONS } from '../../src/stage/colours.ts'
import { STROKES, type Figure } from '../../shared/drawings.ts'

/** A made photo: the real sheet, filled in with the sample drawings, laid on a table and seen by a camera. Not a photo of paper. */
export type Shot = {
  figures?: (Figure | null)[]
  faces?: (Face | null | [Face, Face])[]
  /** Text for each line, or true for a scribble that stands for handwriting. */
  lines?: (string | boolean)[]
  /** Degrees clockwise. */
  turn?: number
  /** Degrees the phone leans. */
  tilt?: [number, number]
  /** How dark the shadow over one side is, 0 to 1. */
  shade?: number
  /** Lamp colour over everything. */
  lamp?: string
  /** How much of the frame the sheet fills. */
  zoom?: number
  shift?: [number, number]
  grain?: boolean
  letters?: string
  /** The address printed at the foot of the sheet. */
  host?: string
  /** Leaves out the small square that marks our sheet. */
  strange?: boolean
}

const path = (s: Stroke) => s.p.reduce((d, v, i) => d + (i % 2 ? ` ${v}` : `${i ? 'L' : 'M'}${v}`), '') + (s.p.length === 2 ? 'h.1' : '')
const drawing = (figure: Figure, { x, y, size }: { x: number; y: number; size: number }) =>
  `<g transform="translate(${x} ${y}) scale(${size / 1000})" class="crayon">${STROKES[figure].map((s) => `<path d="${path(s)}" stroke="${CRAYONS[s.c]}" stroke-width="${s.w}"/>`).join('')}</g>`

/** A pen circle that does not quite close, a little off the middle. */
const ring = (cx: number, cy: number, i: number) => {
  const dots = Array.from({ length: 30 }, (_, k) => {
    const a = -1.4 + (k / 29) * 6.05
    const r = 57 + 3 * Math.sin(k * 0.7 + i)
    return `${(cx + 3 - i + r * Math.cos(a)).toFixed(1)} ${(cy + 2 + r * Math.sin(a)).toFixed(1)}`
  })
  return `<path class="pen" d="M${dots.join('L')}"/>`
}
const scribble = (x: number, y: number) =>
  `<path class="pen" d="M${x + 20} ${y + 60}h330${Array.from({ length: 9 }, (_, k) => `M${x + 30 + k * 36} ${y + 60}v${30 + (k % 3) * 8}q18 8 20 -14`).join('')}"/>`

export async function madePhoto(browser: Browser, sheetPage: Page, shot: Shot = {}): Promise<Buffer> {
  const { figures = ['king', 'cat', 'elephant'], faces = ['angry', 'whisper', 'laugh'], lines = [true, true, true] } = shot
  await sheetPage.locator('.sheet').waitFor()
  const { svg, css } = await sheetPage.evaluate(() => ({
    svg: document.querySelector('.sheet')!.outerHTML,
    css: [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText).filter((t) => /\.(sheet|face-art)\b/.test(t) && !t.startsWith('@media')).join('\n'),
  }))
  const ink = ROWS.map((row, i) => {
    const figure = figures[i]
    const line = lines[i]
    return [
      figure ? drawing(figure, row.draw) : '',
      typeof line === 'string' ? line.split('\n').map((part, k) => `<text class="hand" x="${row.say.x + 12}" y="${row.say.y + 64 + k * 62}" transform="rotate(-1.2 ${row.say.x} ${row.say.y})">${part}</text>`).join('') : line ? scribble(row.say.x, row.say.y) : '',
      ...[faces[i] ?? []].flat().map((f) => ring(row.faces.x[FACES.indexOf(f as Face)]!, row.faces.y, i)),
    ].join('')
  }).join('')
  const paper = shot.strange ? svg.replace(/<rect[^>]*width="28"[^>]*>(<\/rect>)?/, '') : svg
  const [lean, side] = shot.tilt ?? [0, 0]
  const [dx, dy] = shot.shift ?? [0, 0]
  const shade = shot.shade ?? 0
  const html = `<!doctype html><style>
    ${shot.letters ? `@font-face { font-family: Hand; src: url(${shot.letters}) }` : ''}
    :root { --ink: #111; background: #fff; } body { margin: 0; width: 900px; height: 1200px; overflow: hidden; perspective: 1500px; background: #8a5f3c repeating-linear-gradient(92deg, #0002 0 3px, #0000 3px 17px, #fff1 17px 19px, #0000 19px 60px); font-family: 'Noto Sans', 'Noto Sans Devanagari', sans-serif; }
    ${css}
    .sheet { position: absolute; left: 0; top: 0; width: 900px !important; rotate: none !important; box-shadow: 0 6px 24px #0007 !important; transform-origin: 50% 50%;
      transform: translate(${dx}px, ${dy - 36}px) rotateX(${lean}deg) rotateY(${side}deg) rotate(${shot.turn ?? 0}deg) scale(${shot.zoom ?? 0.86}); }
    .sheet .crayon { ${shot.grain ? 'filter: url(#wax);' : ''} } .sheet .crayon path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .sheet .pen { fill: none; stroke: #1b2c6b; stroke-width: 5; stroke-linecap: round; }
    .sheet .hand { font: 52px Hand, 'Noto Sans Devanagari', sans-serif; fill: #1b2c6b; }
    .light { position: absolute; inset: 0; background: linear-gradient(118deg, #0000 30%, rgb(20 12 0 / ${shade}) 62%), ${shot.lamp ?? '#0000'}; mix-blend-mode: multiply; }
  </style>
  <svg width="0" height="0"><filter id="wax" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.700"/><feComposite in="SourceGraphic" operator="in"/></filter></svg>
  ${paper.replace(/<\/svg>$/, `${ink}</svg>`).replace(/localhost:\d+/, shot.host ?? '$&')}<div class="light"></div>`
  const context = await browser.newContext({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2 })
  const camera = await context.newPage()
  await camera.setContent(html)
  await camera.evaluate(() => document.fonts.ready)
  const photo = await camera.screenshot({ type: 'jpeg', quality: 88 })
  await context.close()
  return photo
}
