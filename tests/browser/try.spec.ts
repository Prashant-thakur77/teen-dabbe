import { expect, test } from '@playwright/test'
import { en } from '../../src/text/en.ts'
import { makeBox, pageIsFine, open } from './help.ts'

test('one visitor is the grandfather and then the child, from the sample comic', async ({ page, context }) => {
  test.setTimeout(60_000)
  await open(page, '/try')
  await pageIsFine(page)
  await page.getByRole('button', { name: 'Make the copy' }).click()
  // A phone cannot reach a page on this computer, so there is no code to scan.
  await expect(page.getByText('No code here')).toBeVisible()
  await pageIsFine(page)

  const [his] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'His page' }).click()])
  await his.getByRole('button', { name: en.open }).click()
  for (const face of [en.faces.angry, en.faces.whisper, en.faces.sad]) {
    await his.locator('.paper').click()
    await his.getByRole('button', { name: face }).click()
    await his.getByRole('button', { name: en.next }).click()
  }
  await expect(his.getByRole('heading', { name: en.score.replace('{n}', '2').replace('{of}', '3') })).toBeVisible()

  const [hers] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'Her page' }).click()])
  await expect(hers.getByRole('heading', { name: 'All the guesses are in.' })).toBeVisible()
  await expect(hers.getByText('2 of 3 faces were heard right.')).toBeVisible()
})

test('every step leads where it says', async ({ page }) => {
  await open(page, '/judges')
  await page.getByRole('link', { name: 'Draw box one' }).click()
  await makeBox(page, 'मेरा आम कहाँ गया', 'Sad')
  await page.getByText('Behind the curtain').click()
  await expect(page.locator('.curtain li').first()).toBeVisible()
  await page.goto('/judges')
  await page.getByRole('link', { name: 'Meet the king' }).click()
  await expect(page.getByRole('heading', { name: /Mithi is five/ })).toBeVisible()
})

test('a matchbox opens to its answer, and shuts the one before', async ({ page }) => {
  await open(page, '/try')
  const boxes = page.locator('.drawers details')
  await expect(boxes).toHaveCount(5)
  await boxes.nth(0).locator('summary').click()
  await expect(page.getByText('Code compares the performance with her line')).toBeVisible()
  await boxes.nth(4).locator('summary').click()
  await expect(page.locator('.drawers details[open]')).toHaveCount(1)
  // The lid has slid clear of the words.
  await expect.poll(() => boxes.nth(4).evaluate((b) => {
    const words = document.createRange()
    words.selectNodeContents(b.querySelector('p')!)
    return b.querySelector('summary')!.getBoundingClientRect().bottom <= words.getBoundingClientRect().top
  })).toBe(true)
  await page.keyboard.press('Enter')
  await expect(page.locator('.drawers details[open]')).toHaveCount(0)
  await pageIsFine(page)
})
