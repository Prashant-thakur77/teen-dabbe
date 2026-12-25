import { expect, test } from '@playwright/test'
import { ta } from '../../src/text/ta.ts'
import { drawMan, open, pageIsFine, touchMouth } from './help.ts'

test.use({ serviceWorkers: 'allow' })

test('with the internet gone, the story plays the same three times', async ({ page, context }) => {
  const { sounds } = await open(page, '/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state)).toBe('activated')
  await context.setOffline(true)
  for (let run = 1; run <= 3; run++) {
    await page.goto('/')
    const before = await sounds()
    for (const [figure, face, answer] of [['king', 'Angry', 'Yes. She picked angry.'], ['cat', 'Sad', 'She picked whispering. You heard sad.'], ['king', 'Laughing', 'Yes. She picked laughing.']] as const) {
      await page.getByRole('button', { name: `Play the ${figure}'s line` }).click()
      await page.getByRole('group', { name: 'Which face did she pick?' }).getByRole('button', { name: new RegExp(face) }).click()
      await expect(page.getByRole('heading', { name: answer })).toBeVisible()
      await page.getByRole('button', { name: /Next box|How did I do/ }).click()
    }
    await expect(page.getByRole('heading', { name: 'You heard 2 of 3.' })).toBeVisible()
    expect(await sounds()).toBeGreaterThan(before)
  }
})

test('she can go on drawing without the internet, and nothing is lost', async ({ page, context }) => {
  await open(page, '/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.goto('/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('राजा आ गया')
  await page.getByRole('button', { name: 'These words' }).click()
  await page.getByRole('button', { name: /Angry/ }).click()
  await expect(page.getByRole('heading', { name: /offline|internet/i })).toBeVisible()
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
})

test("nothing of a family's comic is kept in the browser's store", async ({ page }) => {
  await open(page, '/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.goto('/c/aaaaaaaaaaaaaaaaaaaaaa')
  await expect(page.getByRole('heading')).toBeVisible()
  const kept = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname)))).flat())
  expect(kept.length).toBeGreaterThan(10)
  expect(kept.filter((p) => p.startsWith('/api/') || p.startsWith('/c/'))).toEqual([])
})

test('when a page cannot be fetched, it says so and offers another try', async ({ page }) => {
  await page.route('**/assets/Results-*.js', (r) => r.abort())
  await open(page, '/results')
  await expect(page.getByRole('heading', { name: 'This page did not load.' })).toBeVisible()
  await page.unroute('**/assets/Results-*.js')
  await page.getByRole('link', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Can you hear a feeling' })).toBeVisible()
})

test('a page that breaks says so in his language instead of going blank', async ({ page }) => {
  await page.route('**/api/comic/*', (r) => r.fulfill({ json: { mine: false, childLang: 'hi-IN', elderLang: 'ta-IN', boxes: null } }))
  await open(page, '/c/aaaaaaaaaaaaaaaaaaaaaa#l=ta-IN')
  await expect(page.getByRole('heading', { name: ta.broke })).toBeVisible()
  await expect(page.getByRole('button', { name: ta.tryAgain })).toBeVisible()
  await pageIsFine(page)
})
