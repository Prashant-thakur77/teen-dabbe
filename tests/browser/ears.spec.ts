import { expect, test } from '@playwright/test'
import { pageIsFine, open } from './help.ts'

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
  await expect(page.getByText('இப்போ நான் என்ன சாப்பிடுவேன்?')).toBeVisible()
  const before = await sounds()
  await page.locator('.label').getByRole('button', { name: 'In his Tamil' }).click()
  await expect.poll(sounds).toBe(before + 1)
  await page.getByRole('button', { name: 'My turn' }).click()
  await expect(page.getByRole('main').getByRole('link', { name: 'Make yours' })).toHaveAttribute('href', '/make')
})

test('the ear game deals six lines and says which voice it was only after the guess', async ({ page }) => {
  await open(page, '/results')
  const replies: string[] = []
  page.on('response', async (r) => {
    if (r.url().includes('/api/sample/deal')) replies.push(await r.text())
  })
  await page.getByRole('button', { name: 'Play line 1 of 6' }).click()
  const ears = page.locator('#ears')
  for (let i = 1; i <= 6; i++) {
    await expect(ears.getByRole('heading', { name: `Line ${i}. Which face?` })).toBeVisible()
    await expect(ears.getByText(/This one was performed|This was the plain voice/)).toHaveCount(0)
    await ears.getByRole('group', { name: 'Which face do you hear?' }).getByRole('button', { name: /Sad/ }).click()
    await expect(ears.getByText(/This one was performed|This was the plain voice/)).toBeVisible()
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

test('the listening test refuses stand-in sounds', async ({ page }) => {
  await open(page, '/listen/a')
  await pageIsFine(page)
  await page.getByRole('group', { name: /understand Hindi/ }).getByLabel('Yes').check()
  await page.getByRole('group', { name: /first time/ }).getByLabel('Yes').check()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('alert')).toContainText('The test is not ready')
})

test('a listener hears twelve lines, never sees an answer, and can come back after a reload', async ({ page }) => {
  const clip = '/sample/home/n1-sad.wav'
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

test('the results page is honest before the test has run', async ({ page }) => {
  await open(page, '/results')
  await expect(page.getByText('The listening test has not run yet.')).toBeVisible()
  await expect(page.getByText('No counted guesses yet.')).toBeVisible()
  await pageIsFine(page)
})
