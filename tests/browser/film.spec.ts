import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { pageIsFine, open } from './help.ts'

test('a finished comic becomes a film on the device, with the internet gone', async ({ page }) => {
  test.setTimeout(90_000)
  await open(page, '/try')
  const id = await page.evaluate(async () => {
    const post = (path: string, body: object) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json())
    const made = (await post('/api/comic/sample', { to: 'en-IN' })) as { id: string }
    localStorage.setItem('td.comics.v1', JSON.stringify([{ ...made, names: { from: 'Mithi', to: 'Nana' } }]))
    for (const [n, face] of [[1, 'angry'], [2, 'sad']]) await post(`/api/comic/${made.id}/guess`, { n, face })
    return made.id
  })
  // While a face is still a secret there is no film that could show it.
  await page.goto(`/c/${id}`)
  await expect(page.getByRole('heading', { name: 'The guessing has begun.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keep it as a film' })).toHaveCount(0)
  await page.evaluate((id) => fetch(`/api/comic/${id}/guess`, { method: 'POST', body: '{"n":3,"face":"laugh"}' }), id)

  const button = page.getByRole('button', { name: 'Keep it as a film' })
  await expect(button).toBeVisible({ timeout: 15_000 })
  await pageIsFine(page)
  await page.context().setOffline(true)
  await button.click()
  const film = page.locator('.film video')
  await expect(film).toBeVisible({ timeout: 60_000 })
  const seen = await film.evaluate(async (v: HTMLVideoElement) => {
    if (v.readyState < 1) await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }))
    // Colours at one moment of the picture: the yellow page, and crayon red somewhere on the king.
    v.currentTime = 3.6
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }))
    const c = document.createElement('canvas')
    c.width = 72
    c.height = 128
    const g = c.getContext('2d')!
    g.drawImage(v, 0, 0, 72, 128)
    const dots = g.getImageData(0, 0, 72, 128).data
    let red = 0
    for (let i = 0; i < dots.length; i += 4) if (dots[i]! > 190 && dots[i + 1]! < 110 && dots[i + 2]! < 110) red++
    return { wide: v.videoWidth, high: v.videoHeight, seconds: v.duration, corner: [...dots.slice(0, 3)], red }
  })
  expect(seen).toMatchObject({ wide: 720, high: 1280 })
  expect(seen.seconds).toBeGreaterThan(9)
  expect(seen.corner[0]).toBeGreaterThan(235)
  expect(seen.corner[2]).toBeLessThan(90)
  expect(seen.red).toBeGreaterThan(20)

  // The saved file is silent under the title and speaks when the first box does.
  const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Save the film' }).click()])
  expect(saved.suggestedFilename()).toBe('teen-dabbe.mp4')
  const loud = await page.evaluate(async (b64) => {
    const wave = (await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer)).getChannelData(0)
    const most = (from: number, to: number) => wave.slice(from * 48_000, to * 48_000).reduce((m, x) => Math.max(m, Math.abs(x)), 0)
    return { title: most(0, 2.2), voice: most(2.4, 4) }
  }, readFileSync(await saved.path()).toString('base64'))
  expect(loud.title).toBeLessThan(0.01)
  expect(loud.voice).toBeGreaterThan(0.05)
  await pageIsFine(page)
})

test('the finished comic prints on one sheet, without the buttons', async ({ page }) => {
  await open(page, '/try')
  const id = await page.evaluate(async () => {
    const made = (await fetch('/api/comic/sample', { method: 'POST', body: '{"to":"en-IN"}' }).then((r) => r.json())) as { id: string }
    localStorage.setItem('td.comics.v1', JSON.stringify([made]))
    return made.id
  })
  await page.goto(`/c/${id}`)
  await expect(page.getByRole('heading', { name: 'Waiting for the first guess.' })).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.strip .performer')).toHaveCount(3)
  await expect(page.locator('.strip .to-come')).toBeVisible()
  await expect(page.locator('.waits .envelope')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Delete this comic now' })).toBeHidden()
  await expect(page.locator('.top')).toBeHidden()
})
