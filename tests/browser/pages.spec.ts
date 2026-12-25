import { expect, test } from '@playwright/test'
import { open, pageIsFine } from './help.ts'

test('how it works: every check on the page is the real one, and can be tried', async ({ page }) => {
  const { sounds } = await open(page, '/how')
  await expect(page.getByRole('heading', { level: 1, name: 'Follow four words' })).toBeVisible()
  await pageIsFine(page)

  const ears = page.locator('#ears')
  await expect(ears.getByRole('status')).toContainText('The first ear has आम, the second has नाम')
  await ears.getByRole('button', { name: 'Other spelling' }).click()
  await expect(ears.getByRole('status')).toContainText('They agree')
  await ears.getByRole('textbox').fill('मेरा आम')
  await expect(ears.getByRole('status')).toContainText('The first ear has')

  const watch = page.locator('#fit')
  await watch.getByRole('button', { name: 'Stop it' }).click()
  await expect(watch.getByRole('status')).toContainText('No. Pretend play')
  await watch.getByRole('button', { name: 'Another one' }).click()
  await watch.getByRole('button', { name: 'Stop it' }).click()
  await expect(watch.getByRole('status')).toContainText('Yes. A private detail')

  const king = page.locator('#king')
  await king.getByRole('button', { name: 'Hear him' }).click()
  await expect.poll(sounds).toBe(1)
  await expect(king.getByRole('status')).toContainText('Four of four words')
  await king.getByRole('button', { name: 'आम' }).click()
  await expect(king.getByRole('status')).not.toContainText('Four of four words')

  const locked = page.locator('#locked')
  await expect(locked.locator('pre')).not.toContainText('angry')
  await locked.getByRole('button', { name: /Sad/ }).click()
  await expect(locked.locator('pre')).toContainText('angry')
  await pageIsFine(page)
})

test('the voices: tap somebody, change the face, turn the dial', async ({ page }) => {
  const { sounds } = await open(page, '/voices')
  await pageIsFine(page)
  await page.getByRole('button', { name: 'The cat' }).click()
  await expect.poll(sounds).toBe(1)
  await expect(page.getByRole('button', { name: 'The cat' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('group', { name: 'How they say it' }).getByRole('button', { name: /Whispering/ }).click()
  await expect.poll(sounds).toBe(2)
  await expect(page.locator('.cast-row li').nth(1)).toHaveAttribute('data-face', 'whisper')

  const dial = page.getByRole('slider', { name: 'Language' })
  await dial.focus()
  await page.keyboard.press('ArrowRight')
  await expect(dial).toHaveAttribute('aria-valuetext', 'English')
  await expect(page.locator('.radio-line')).toContainText('Hear it in English')
  await expect.poll(sounds).toBe(3)
  // Passing six stations without stopping plays one line, not six.
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight')
  await expect(dial).toHaveAttribute('aria-valuetext', 'Odia')
  await expect.poll(sounds).toBe(4)
  await pageIsFine(page)
})
