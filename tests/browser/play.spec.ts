import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { open, pageIsFine } from './help.ts'

test('do you need the words: ten lines, the language only after the guess, and a card to keep', async ({ page }) => {
  test.setTimeout(90_000)
  const { sounds } = await open(page, '/play')
  const game = page.locator('.ears')
  await expect(game.getByRole('heading', { level: 1, name: 'Do you need the words?' })).toBeVisible()
  await pageIsFine(page)
  expect(await sounds()).toBe(0)
  await game.getByRole('button', { name: 'Hear the first' }).click()
  for (let i = 1; i <= 10; i++) {
    await expect(game.getByRole('heading', { name: 'How is it said?' })).toBeVisible()
    await expect(game.locator('.panel')).not.toContainText('it was')
    await expect(game.getByRole('button', { name: /^Laughing/ })).toBeEnabled()
    await game.getByRole('button', { name: /^Laughing/ }).click()
    await expect(game.getByRole('heading', { name: /And it was \w+\./ })).toBeVisible()
    if (i === 1) await pageIsFine(page)
    await game.getByRole('button', { name: i === 10 ? 'How did I do?' : 'Next line' }).click()
  }
  // Laughing comes two or three times in ten, so somebody who always says it has two or three.
  await expect(game.getByRole('heading', { name: /^[23] of 10\.$/ })).toBeVisible()
  await expect(game.locator('.heard-in li')).toHaveCount(10)
  await pageIsFine(page)
  const [card] = await Promise.all([page.waitForEvent('download'), game.getByRole('button', { name: 'Keep the card' }).click()])
  const png = readFileSync(await card.path())
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350])
  await game.getByRole('button', { name: 'Ten new lines' }).click()
  await expect(game.getByRole('button', { name: 'Hear the first' })).toBeVisible()
})

test('do you need the words: the keys 1 to 4 guess too', async ({ page }) => {
  await open(page, '/play')
  await page.getByRole('button', { name: 'Hear the first' }).click()
  await expect(page.locator('.ears .face').first()).toBeEnabled()
  await page.keyboard.press('2')
  await expect(page.locator('.ears').getByRole('heading', { name: /And it was/ })).toBeVisible()
})

test('act it out: a voice is taped, guessed and let go, and nothing is sent', async ({ page, context }) => {
  await context.grantPermissions(['microphone'])
  const sent: string[] = []
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()) })
  await open(page, '/play')
  const act = page.locator('.act')
  await act.getByRole('button', { name: 'I am alone with it' }).click()
  await expect(act.getByRole('heading', { name: /^Say this/ })).toBeFocused()
  await act.getByRole('button', { name: 'Record it' }).click()
  await page.waitForTimeout(900)
  await act.getByRole('button', { name: /Tap when done/ }).click()
  await act.getByRole('button', { name: 'Player two has it' }).click()
  await act.getByRole('button', { name: 'Hear player one' }).click()
  await act.getByRole('button', { name: /^Sad/ }).click()
  await expect(act.getByRole('status')).toContainText('understood so far')
  await pageIsFine(page)
  await act.getByRole('button', { name: /^Hear (Nani|the)/ }).click()
  await act.getByRole('button', { name: 'Swap' }).click()
  await expect(act.getByRole('heading', { name: 'Player two, take the phone.' })).toBeVisible()
  expect(sent).toEqual([])
})

test('act it out: without a microphone the line is said out loud', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')) })
  await open(page, '/play')
  const act = page.locator('.act')
  await act.getByRole('button', { name: 'I am alone with it' }).click()
  await act.getByRole('button', { name: 'Record it' }).click()
  await expect(act.getByRole('alert')).toContainText('The microphone is off')
  await act.getByRole('button', { name: 'I said it out loud' }).click()
  await expect(act.getByRole('button', { name: /Hear player/ })).toHaveCount(0)
  await act.getByRole('button', { name: /^Angry/ }).click()
  await expect(act.getByRole('button', { name: 'Swap' })).toBeVisible()
})

test('act it out: a tap that was too short says so', async ({ page }) => {
  await open(page, '/play')
  const act = page.locator('.act')
  await act.getByRole('button', { name: 'I am alone with it' }).click()
  // As quick as a finger that slips: the second tap comes the moment the button is there.
  await page.evaluate(() => new MutationObserver(() => document.querySelector<HTMLElement>('.act .taping')?.click()).observe(document.querySelector('.act')!, { childList: true, subtree: true }))
  await act.getByRole('button', { name: 'Record it' }).click()
  await expect(act.getByRole('alert')).toContainText('too short')
})

test('the same three lines: other faces tell another story', async ({ page }) => {
  await open(page, '/play')
  const ways = page.locator('.ways')
  await ways.getByRole('button', { name: 'Tell it' }).click()
  await expect(ways.locator('.ways-story')).toHaveText('Somebody is hiding, there is a feast, and that is the end of the party.', { timeout: 20_000 })
  await ways.getByRole('group', { name: 'How the cat says it' }).getByRole('button', { name: 'Angry' }).click()
  await expect(ways.locator('.ways-story')).toHaveCount(0)
  await ways.getByRole('button', { name: 'Tell it' }).click()
  await expect(ways.locator('.ways-story')).toContainText('Somebody is tired of waiting', { timeout: 20_000 })
  await expect(ways.locator('.ways-count')).toHaveText('2 told so far, of 64')
})
