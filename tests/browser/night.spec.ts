import { expect, test } from '@playwright/test'
import { drawMan, makeBox, open, pageIsFine, touchMouth } from './help.ts'

test('the night lamp darkens the room, keeps the paper lit, and is remembered', async ({ page }) => {
  await open(page, '/make')
  const lamp = page.getByRole('button', { name: 'Night lamp' })
  await expect(lamp).toHaveAttribute('aria-pressed', 'false')
  await lamp.click()
  await expect(lamp).toHaveAttribute('aria-pressed', 'true')
  await pageIsFine(page)
  await page.reload()
  await expect(lamp).toHaveAttribute('aria-pressed', 'true')
  const light = (of: string) => page.locator(of).first().evaluate((e) => {
    const [r, g, b] = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)!.map(Number) as [number, number, number]
    return (r * 2 + g * 5 + b) / 8
  })
  expect(await light('html')).toBeLessThan(40)
  expect(await light('.paper')).toBeGreaterThan(200)
  await makeBox(page, 'मेरा आम कहाँ गया?', 'Angry')
  await pageIsFine(page)
  // Her words on their slip stand on lit paper too.
  await page.getByRole('button', { name: 'Next box' }).click()
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('आम यहाँ है')
  await page.getByRole('button', { name: 'These words' }).click()
  await expect(page.locator('blockquote.line')).toBeVisible()
  expect(await light('blockquote.line')).toBeGreaterThan(200)
  await pageIsFine(page)
  // The printed pages keep their printed colours.
  await page.goto('/')
  await expect(page.locator('html')).not.toHaveAttribute('data-night')
})

test('a device that is dark already gets the lamp by itself, and can turn it off', async ({ browser }) => {
  const page = await (await browser.newContext({ colorScheme: 'dark' })).newPage()
  await open(page, '/paper')
  const lamp = page.getByRole('button', { name: 'Night lamp' })
  await expect(lamp).toHaveAttribute('aria-pressed', 'true')
  await pageIsFine(page)
  await lamp.click()
  await page.reload()
  await expect(lamp).toHaveAttribute('aria-pressed', 'false')
  await page.context().close()
})
