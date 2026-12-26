import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { PRINTED } from '../../shared/printed.ts'

/** Counts the sounds that really start, and fails the test on any error in the page. */
export async function open(page: Page, path: string): Promise<{ sounds(): Promise<number>; playing(): Promise<number> }> {
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Content Security Policy')) throw new Error(m.text())
  })
  await page.addInitScript(() => {
    const w = window as unknown as { started: number; playing: number }
    w.started = w.playing = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...a: []) {
      if (this.context instanceof AudioContext) {
        w.started++
        w.playing++
        this.addEventListener('ended', () => w.playing--)
      }
      return start.apply(this, a)
    }
  })
  await page.goto(path)
  return {
    sounds: () => page.evaluate(() => (window as unknown as { started: number }).started),
    playing: () => page.evaluate(() => (window as unknown as { playing: number }).playing),
  }
}

/** A stick man on the drawing board: head, body, arms, legs and a mouth. */
export async function drawMan(page: Page): Promise<void> {
  // After a reload the browser scrolls back to where the page was, a moment later. The paper has to be in sight and at rest.
  await page.waitForLoadState('networkidle')
  await page.locator('.board').scrollIntoViewIfNeeded()
  const paper = (await page.locator('.board').boundingBox())!
  const go = async (points: [number, number][]) => {
    const [first, ...rest] = points.map(([x, y]) => [paper.x + paper.width * x, paper.y + paper.height * y] as const)
    await page.mouse.move(...first!)
    await page.mouse.down()
    for (const p of rest) await page.mouse.move(...p)
    await page.mouse.up()
  }
  await go(Array.from({ length: 21 }, (_, i) => [0.5 + 0.16 * Math.sin(i / 3.18), 0.34 - 0.16 * Math.cos(i / 3.18)]))
  await go([[0.5, 0.5], [0.5, 0.65], [0.5, 0.8]])
  await go([[0.3, 0.6], [0.5, 0.58], [0.7, 0.6]])
  await go([[0.38, 0.95], [0.5, 0.8], [0.62, 0.95]])
  await go([[0.43, 0.42], [0.5, 0.43], [0.57, 0.42]])
}

export async function touchMouth(page: Page): Promise<void> {
  const paper = (await page.locator('.touch-layer').boundingBox())!
  await page.locator('.touch-layer').click({ position: { x: paper.width / 2, y: paper.height * 0.42 } })
}

/** What is still sliding in is measured where it comes to rest. A picture that was put in a moment ago starts to move one frame later. */
async function atRest(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const moving = () => document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.playState !== 'finished' && Number.isFinite(a.effect?.getComputedTiming().endTime))
    for (let still = 0; still < 2;) {
      await new Promise((r) => requestAnimationFrame(r))
      const left = moving()
      still = left.length ? 0 : still + 1
      await Promise.allSettled(left.map((a) => a.finished))
    }
  })
}

/** No accessibility error, and nothing that runs off the side of the screen. */
export async function pageIsFine(page: Page): Promise<void> {
  await atRest(page)
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll('main *, header *, footer *')]
      .filter((e) => !e.closest('.performer, .stands, .unseen, .wide-table, pre, svg, [aria-hidden=true]') && e.getClientRects().length > 0)
      // The four kings lie over each other like trays, and the four labels are tilted. Their own tests look for cut words.
      .filter((e) => !e.closest('.king, .four-cards'))
      // A row made to be swiped sideways may be wider than the screen.
      .filter((e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p !== document.body && p !== document.documentElement) return false; return true })
      .filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 })
      .map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}`),
  )
  expect(cut).toEqual([])
  // The label typeface holds only the words it was cut for. Any other word would fall apart into two faces.
  const known = new Set([...PRINTED.hi, ...PRINTED.ta].flatMap((t) => t.split(/[\s?!।,.]+/)))
  const printed = await page.evaluate(() => [...document.querySelectorAll('.print')].flatMap((e) => (e.textContent ?? '').match(/[\u0900-\u097f\u0b80-\u0bff\u200c\u200d]+/g) ?? []))
  expect(printed.map((w) => w.replaceAll('।', '')).filter((w) => w && !known.has(w))).toEqual([])
  let { violations } = await new AxeBuilder({ page }).analyze()
  // A box that began to fade in during the count is measured once more. A real fault is still there the second time.
  if (violations.length) {
    await atRest(page)
    violations = (await new AxeBuilder({ page }).analyze()).violations
  }
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}

/** One finished box on her side, from bare paper to the end of its performance. */
export async function makeBox(page: Page, line: string, face: string): Promise<void> {
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill(line)
  await page.getByRole('button', { name: 'These words' }).click()
  await page.getByRole('button', { name: new RegExp(face) }).click()
  await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
}
