import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { open, pageIsFine } from './help.ts'

test('a scribble to start from: another one, then it is hers', async ({ page }) => {
  await open(page, '/make')
  const give = page.getByRole('button', { name: 'Start from a scribble' })
  const inks = () => page.evaluate(() => (JSON.parse(localStorage.getItem('td.draft.v1') ?? sessionStorage.getItem('td.draft.v1') ?? '{}') as object))
  await give.click()
  await expect(page.getByRole('heading', { name: 'Who is hiding in it?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeEnabled()
  const one = JSON.stringify(await inks())
  await give.click()
  await expect.poll(async () => JSON.stringify(await inks())).not.toBe(one)
  await pageIsFine(page)

  // Her own line makes it her drawing. Nothing offers to take it away any more.
  const paper = (await page.locator('.bench .paper').boundingBox())!
  await page.mouse.move(paper.x + paper.width * 0.4, paper.y + paper.height * 0.4)
  await page.mouse.down()
  await page.mouse.move(paper.x + paper.width * 0.6, paper.y + paper.height * 0.45, { steps: 5 })
  await page.mouse.up()
  await expect(give).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Draw someone from your story.' })).toBeVisible()

  // Two steps back, and the paper is bare again.
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(give).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeDisabled()
})

test('those from the story become stickers, once no face is a secret, with the internet gone', async ({ page }) => {
  test.setTimeout(90_000)
  await open(page, '/try')
  const id = await page.evaluate(async () => {
    const post = (path: string, body: object) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json())
    const made = (await post('/api/comic/sample', { to: 'en-IN' })) as { id: string }
    localStorage.setItem('td.comics.v1', JSON.stringify([made]))
    for (const [n, face] of [[1, 'angry'], [2, 'sad']]) await post(`/api/comic/${made.id}/guess`, { n, face })
    return made.id
  })
  await page.goto(`/c/${id}`)
  await expect(page.getByRole('heading', { name: 'The guessing has begun.' })).toBeVisible()
  const make = page.getByRole('button', { name: 'Make stickers' })
  await expect(make).toHaveCount(0)
  await page.evaluate((id) => fetch(`/api/comic/${id}/guess`, { method: 'POST', body: '{"n":3,"face":"laugh"}' }), id)
  await expect(make).toBeVisible({ timeout: 15_000 })
  await page.context().setOffline(true)
  await make.click()
  const all = page.locator('.stickers li')
  await expect.poll(() => all.count(), { timeout: 40_000 }).toBeGreaterThanOrEqual(8)
  await expect(page.getByText('Tap one to send it or save it.')).toBeVisible()
  await page.waitForTimeout(800)
  await pageIsFine(page)

  // What is saved is a square with see-through corners, a white edge and crayon in it.
  const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Make stickers: Angry' }).first().click()])
  expect(saved.suggestedFilename()).toBe('teen-dabbe-1-angry.png')
  const seen = await page.evaluate(async (b64) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }))
    const c = document.createElement('canvas')
    ;[c.width, c.height] = [image.width, image.height]
    const g = c.getContext('2d')!
    g.drawImage(image, 0, 0)
    const { data } = g.getImageData(0, 0, c.width, c.height)
    let [clear, white, crayon] = [0, 0, 0]
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]! < 10) clear++
      else if (Math.min(data[i]!, data[i + 1]!, data[i + 2]!) > 240) white++
      else crayon++
    }
    const all = data.length / 4
    return { size: [c.width, c.height], corner: data[3], clear: clear / all, white: white / all, crayon: crayon / all }
  }, readFileSync(await saved.path()).toString('base64'))
  expect(seen).toMatchObject({ size: [512, 512], corner: 0 })
  expect(seen.clear).toBeGreaterThan(0.2)
  expect(seen.white).toBeGreaterThan(0.1)
  expect(seen.crayon).toBeGreaterThan(0.04)
})
