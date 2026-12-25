import { expect, test } from '@playwright/test'
import { drawMan, noAxeErrors, open, touchMouth } from './help.ts'

test('draw, touch, type, pick a face, hear it, and make a comic', async ({ page }) => {
  const { sounds } = await open(page, '/make')
  await noAxeErrors(page)
  const story = [['राजा आ गया', 'Angry'], ['आम यहाँ है', 'Whispering'], ['सब लोग बाहर हैं', 'Laughing']] as const
  for (const [line, face] of story) {
    await drawMan(page)
    await page.getByRole('button', { name: 'Done drawing' }).click()
    await touchMouth(page)
    await page.getByRole('button', { name: 'This one' }).click()
    await page.getByRole('button', { name: 'Type it' }).click()
    await page.getByLabel('Her words').fill(line)
    await page.getByRole('button', { name: 'These words' }).click()
    const before = await sounds()
    await page.getByRole('button', { name: new RegExp(face) }).click()
    await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
    await expect.poll(sounds).toBeGreaterThan(before)
    await noAxeErrors(page)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Three boxes. Your comic.' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Three boxes. Your comic.' })).toBeVisible()
  await noAxeErrors(page)
})

test('a grown-up says the line', async ({ page }) => {
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Say it', exact: true }).click()
  await page.getByRole('button', { name: "A grown-up's" }).click()
  await expect(page.getByRole('heading', { name: 'Kaan is listening.' })).toBeVisible()
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('heading', { name: /Kaan (heard:|is not sure\.)/ })).toBeVisible()
  await expect(page.getByText('राजा आ गया')).toBeVisible()
  await page.getByRole('button', { name: 'Yes, that is it' }).click()
  await expect(page.getByRole('heading', { name: 'Which face?' })).toBeVisible()
  // Her recording is never written to the browser's storage.
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('audio/wav')
})

test("a child's own microphone needs a family code", async ({ page }) => {
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Say it', exact: true }).click()
  await page.getByRole('button', { name: "A child's" }).click()
  await page.getByLabel('We have a family code').fill('wrong')
  await page.getByRole('button', { name: 'Use the code' }).click()
  await page.waitForTimeout(900)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText('Say her line for her, just as she said it.')).toBeVisible()
})

test('a touch on bare paper asks again, and a box can be silent', async ({ page }) => {
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await page.locator('.touch-layer').click({ position: { x: 8, y: 8 } })
  await expect(page.getByText('Touch the one who is talking.')).toBeVisible()
  await page.getByRole('button', { name: 'Nobody talks here' }).click()
  await expect(page.getByRole('heading', { name: 'Then what happens?' })).toBeVisible()
})

test('undo and clear', async ({ page }) => {
  await open(page, '/make')
  await drawMan(page)
  await expect(page.getByLabel('Paper for box 1. 5 crayon lines.')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Paper for box 1. 4 crayon lines.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear this box' }).click()
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeDisabled()
})
