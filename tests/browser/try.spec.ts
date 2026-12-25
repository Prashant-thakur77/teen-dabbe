import { expect, test } from '@playwright/test'
import { en } from '../../src/text/en.ts'
import { makeBox, noAxeErrors, open } from './help.ts'

test('one visitor is the grandfather and then the child, from the sample comic', async ({ page, context }) => {
  test.setTimeout(60_000)
  await open(page, '/try')
  await noAxeErrors(page)
  await page.getByRole('button', { name: 'Make the copy' }).click()
  await expect(page.getByRole('img', { name: 'His link as a code' })).toBeVisible()
  await noAxeErrors(page)

  const [his] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'His page' }).click()])
  await his.getByRole('button', { name: en.open }).click()
  for (const face of [en.faces.angry, en.faces.whisper, en.faces.sad]) {
    await his.locator('.paper').click()
    await his.getByRole('button', { name: face }).click()
    await his.getByRole('button', { name: en.next }).click()
  }
  await expect(his.getByRole('heading', { name: en.score.replace('{n}', '2').replace('{of}', '3') })).toBeVisible()

  const [hers] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'Her page' }).click()])
  await expect(hers.getByRole('heading', { name: 'He guessed them all.' })).toBeVisible()
  await expect(hers.getByText('He knew her face 2 out of 3 times.')).toBeVisible()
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
