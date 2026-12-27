import { expect, test } from '@playwright/test'
import { pageIsFine, open } from './help.ts'
import CLIPS from '../../shared/home-clips.json' with { type: 'json' }

test("her grandfather's box comes after her three, in two languages", async ({ page }) => {
  const { sounds } = await open(page, '/')
  for (const [figure, who, face] of [['king', 'she', 'Angry'], ['cat', 'she', 'Whispering'], ['king', 'she', 'Laughing']] as const) {
    await page.getByRole('button', { name: `Play the ${figure}'s line` }).click()
    await page.getByRole('group', { name: `Which face did ${who} pick?` }).getByRole('button', { name: new RegExp(face) }).click()
    await page.getByRole('button', { name: /Next box|How did I do/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'You heard 3 of 3.' })).toBeVisible()
  await page.getByRole('button', { name: 'Open his box' }).click()
  await page.getByRole('button', { name: "Play the elephant's line" }).click()
  await page.getByRole('group', { name: 'Which face did he pick?' }).getByRole('button', { name: /Angry/ }).click()
  await expect(page.getByRole('heading', { name: 'He picked sad. You heard angry.' })).toBeVisible()
  await expect(page.getByRole('blockquote').getByText('இப்போ நான் என்ன சாப்பிடுவேன்?')).toBeVisible()
  const before = await sounds()
  await page.locator('.label').getByRole('button', { name: 'In his Tamil' }).click()
  await expect.poll(sounds).toBe(before + 1)
  await page.getByRole('button', { name: 'See all four boxes' }).click()

  // The finished comic plays from the first line to the last, and only then asks for the next one.
  const boxes = page.locator('.whole-box')
  await expect(boxes).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Now make yours' })).toHaveCount(0)
  await page.evaluate(() => {
    const order: string[] = []
    ;(window as unknown as { order: string[] }).order = order
    new MutationObserver(() => {
      const now = [...document.querySelectorAll('.whole-box')].findIndex((b) => b.getAttribute('aria-pressed') === 'true')
      if (now >= 0 && order.at(-1) !== String(now + 1)) order.push(String(now + 1))
    }).observe(document.querySelector('.whole-boxes')!, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] })
  })
  const heard = await sounds()
  await page.getByRole('button', { name: 'Play the whole story' }).click()
  await expect(page.locator('.whole-line')).toContainText('मेरा आम कहाँ गया?')
  await pageIsFine(page)
  const make = page.getByRole('link', { name: 'Now make yours' })
  await expect(make).toBeVisible({ timeout: 25_000 })
  await expect(make).toBeFocused()
  await expect(make).toHaveAttribute('href', '/make')
  expect(await page.evaluate(() => (window as unknown as { order: string[] }).order)).toEqual(['1', '2', '3', '4'])
  expect(await sounds()).toBe(heard + 4)

  // One box can be heard alone, and a story that was stopped stays stopped.
  await boxes.nth(2).click()
  await expect.poll(sounds).toBe(heard + 5)
  await page.getByRole('button', { name: 'Play it again' }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('link', { name: 'Now make yours' })).toBeVisible()

  // Another sound on the page ends the story, and nothing speaks over it.
  await page.getByRole('button', { name: 'Play it again' }).click()
  await expect(boxes.first()).toHaveAttribute('aria-pressed', 'true')
  const told = await sounds()
  await page.getByRole('group', { name: 'Say it with this face' }).getByRole('button', { name: /Sad/ }).click()
  await expect(page.getByRole('link', { name: 'Now make yours' })).toBeVisible()
  await page.waitForTimeout(2500)
  expect(await sounds()).toBeLessThanOrEqual(told + 2)
})

test('the ear game deals six lines and says which voice it was only after the guess', async ({ page }) => {
  await open(page, '/results')
  const replies: string[] = []
  page.on('response', async (r) => {
    if (r.url().includes('/api/sample/deal')) replies.push(await r.text())
  })
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  const ears = page.locator('#ears')
  // The first guess is lost on the way. What is said about it goes away with the next one.
  await page.route('**/api/sample/guess', (r) => r.fulfill({ status: 500, json: {} }), { times: 1 })
  await ears.getByRole('group', { name: 'Which face do you hear?' }).getByRole('button', { name: /Sad/ }).click()
  await expect(ears.getByRole('alert')).toBeVisible()
  for (let i = 1; i <= 6; i++) {
    await expect(ears.getByRole('heading', { name: `Line ${i}. Which face?` })).toBeVisible()
    await expect(ears.getByText(/This one was performed|That was the plain voice/)).toHaveCount(0)
    await ears.getByRole('group', { name: 'Which face do you hear?' }).getByRole('button', { name: /Sad/ }).click()
    await expect(ears.getByText(/This one was performed|That was the plain voice/)).toBeVisible()
    await expect(ears.getByRole('alert')).toHaveCount(0)
    await ears.getByRole('button', { name: /Play line \d of 6|How did I do/ }).click()
  }
  await expect(ears.getByRole('heading', { name: /You heard \d of 6/ })).toBeVisible()
  await pageIsFine(page)
  // What the browser is told before a guess holds no line, face or voice.
  expect(replies).toHaveLength(6)
  for (const r of replies) expect(Object.keys(JSON.parse(r) as object).sort()).toEqual(['clip', 'figure', 'round', 'standin'])
})

test('the ear game without the internet says so and keeps the page alive', async ({ page, context }) => {
  await open(page, '/results')
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  await expect(page.getByText('The ear game needs the internet.')).toBeVisible()
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  await expect(page.getByRole('heading', { name: 'Line 1. Which face?' })).toBeVisible()
})

test('a round that lay open too long is over, and the next one can be played', async ({ page }) => {
  await open(page, '/results')
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  await page.route('**/api/sample/guess', (r) => r.fulfill({ status: 410, json: { error: { code: 'gone', say: 'That round is over. Take another.', retry: false } } }))
  const faces = page.getByRole('group', { name: 'Which face do you hear?' })
  await faces.getByRole('button', { name: /Sad/ }).click()
  await expect(page.getByRole('alert')).toHaveText('That round is over. Take another.')
  await page.unroute('**/api/sample/guess')
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await faces.getByRole('button', { name: /Sad/ }).click()
  await expect(page.getByText(/This one was performed|That was the plain voice/)).toBeVisible()
})

test('an answer that never comes is given up on, and the page says so', async ({ page }) => {
  await page.clock.install()
  await open(page, '/results')
  await page.route('**/api/sample/deal', () => {})
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  await page.clock.fastForward(21_000)
  await expect(page.getByRole('alert')).toHaveText('The answer took too long. Try again.')
  await page.unroute('**/api/sample/deal')
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  await expect(page.getByRole('heading', { name: 'Line 1. Which face?' })).toBeVisible()
})

test('the page counts your guess at once, and offers its files only when somebody was there before you', async ({ page }) => {
  let before = 0
  await page.route('**/api/results', (r) => r.fulfill({ json: { visitors: before ? [{ set: 'home', lang: 'hi-IN', voice: 'expressive', arm: 'latest', meant: 'sad', heard: 'sad', n: before }] : [], family: [], misses: 0, updated: 0 } }))
  await open(page, '/results')
  const band = page.locator('.results-notes')
  await expect(band).toHaveText('No counted guesses yet. Yours will be the first.')
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  // One that did not arrive is not counted.
  await page.route('**/api/sample/guess', (r) => r.fulfill({ status: 500, json: {} }), { times: 1 })
  const sad = page.getByRole('group', { name: 'Which face do you hear?' }).getByRole('button', { name: /Sad/ })
  await sad.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(band).toContainText('No counted guesses yet.')
  await sad.click()
  await expect(band).toHaveText('1 guess counted so far, and it is yours.')
  before = 4
  await page.reload()
  await expect(band).toContainText('4 guesses counted so far.')
  await expect(band.getByRole('link')).toHaveCount(2)
})

test('the real listening test begins with twelve lines and gives no answer away', async ({ page }) => {
  await open(page, '/listen/a')
  await pageIsFine(page)
  await page.getByRole('group', { name: /understand Hindi/ }).getByLabel('Yes').check()
  await page.getByRole('group', { name: /first time/ }).getByLabel('Yes').check()
  const start = page.waitForResponse('**/api/listen/a/start')
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Line 1 of 12')).toBeVisible()
  const { rounds } = (await (await start).json()) as { rounds: object[] }
  expect(rounds).toHaveLength(12)
  for (const r of rounds) expect(Object.keys(r).sort()).toEqual(['clip', 'round'])
})

test('a listener hears twelve lines, never sees an answer, and can come back after a reload', async ({ page }) => {
  const clip = CLIPS.files['n1-sad']
  const sent: { round: string; heardMs: number }[] = []
  await page.route('**/api/listen/a/start', (r) => r.fulfill({ json: { rounds: Array.from({ length: 12 }, (_, i) => ({ round: `r${i}`, clip })) } }))
  await page.route('**/api/listen/a/guess', async (r) => {
    sent.push(r.request().postDataJSON() as { round: string; heardMs: number })
    await r.fulfill({ status: 204 })
  })
  await open(page, '/listen/a')
  await page.getByRole('group', { name: /understand Hindi/ }).getByLabel('Yes').check()
  await page.getByRole('group', { name: /first time/ }).getByLabel('Yes').check()
  await page.getByRole('button', { name: 'Start' }).click()
  for (let i = 1; i <= 12; i++) {
    await expect(page.getByText(`Line ${i} of 12`)).toBeVisible()
    if (i === 5) await page.reload()
    const sad = page.getByRole('button', { name: /Sad/ })
    await expect(sad).toBeDisabled()
    await page.getByRole('button', { name: 'Play the line' }).click()
    await sad.click()
  }
  await expect(page.getByRole('heading', { name: 'Thank you.' })).toBeVisible()
  expect(sent.map((s) => s.round)).toEqual(Array.from({ length: 12 }, (_, i) => `r${i}`))
  expect(Math.min(...sent.map((s) => s.heardMs))).toBeGreaterThanOrEqual(700)
})

test('a listener who comes back too late can start again', async ({ page }) => {
  const clip = CLIPS.files['n1-sad']
  let old = true
  await page.route('**/api/listen/a/start', (r) => r.fulfill({ json: { rounds: Array.from({ length: 12 }, (_, i) => ({ round: `r${i}`, clip })) } }))
  await page.route('**/api/listen/a/guess', (r) => (old ? r.fulfill({ status: 410, json: { error: { code: 'gone', say: 'That round is over.', retry: false } } }) : r.fulfill({ status: 204 })))
  await open(page, '/listen/a')
  const start = async () => {
    await page.getByRole('group', { name: /understand Hindi/ }).getByLabel('Yes').check()
    await page.getByRole('group', { name: /first time/ }).getByLabel('No').check()
    await page.getByRole('button', { name: 'Start' }).click()
    await page.getByRole('button', { name: 'Play the line' }).click()
    await page.getByRole('button', { name: /Sad/ }).click()
  }
  await start()
  await expect(page.getByRole('alert')).toContainText('the test starts again here')
  old = false
  await start()
  await expect(page.getByText('Line 2 of 12')).toBeVisible()
})

test('the results page is honest before the test has run', async ({ page }) => {
  await page.route('**/api/results', (r) => r.fulfill({ json: { visitors: [], family: [], misses: 0, updated: 0 } }))
  await open(page, '/results')
  await expect(page.getByText('Still to come: the listening test')).toBeVisible()
  await expect(page.getByText('No counted guesses yet.')).toBeVisible()
  await pageIsFine(page)
})
