import { expect, test } from '@playwright/test'
import { pageIsFine, open } from './help.ts'

test('one tap plays the king, and the guess is answered', async ({ page }) => {
  const { sounds } = await open(page, '/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('cannot write yet')
  await pageIsFine(page)

  await page.getByRole('button', { name: "Play the king's line" }).click()
  await expect.poll(sounds).toBe(1)
  const faces = page.getByRole('group', { name: 'Which face did she pick?' })
  await expect(faces.getByRole('button')).toHaveCount(4)
  // Nothing on the page gives the answer away before the guess.
  await expect(page.getByText('मेरा आम कहाँ गया?')).toHaveCount(0)

  await faces.getByRole('button', { name: /Sad/ }).click()
  await expect(page.getByRole('heading', { name: 'She picked angry. You heard sad.' })).toBeVisible()
  await expect(page.getByText('मेरा आम कहाँ गया?')).toBeVisible()
  await expect.poll(sounds).toBe(2)
  await pageIsFine(page)
})

test('a slow phone sees the king before the script has come, and only on the home page', async ({ page, request }) => {
  let letGo = () => {}
  const held = new Promise<void>((r) => (letGo = r))
  await page.route('**/assets/index-*.js', async (r) => { await held; await r.continue() })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('#first path').first()).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('cannot write yet')
  await expect(page.locator('#first')).toHaveCSS('opacity', '1')
  await pageIsFine(page)
  letGo()
  await expect(page.getByRole('button', { name: "Play the king's line" })).toBeVisible()
  await expect(page.locator('#first')).toHaveCount(0)
  expect(await (await request.get('/')).text()).toContain('id="first"')
  expect(await (await request.get('/make')).text()).not.toContain('id="first"')
})

test('the words light up one after another while he says them', async ({ page }) => {
  await open(page, '/')
  await page.getByRole('button', { name: "Play the king's line" }).click()
  // Watches from inside the page, because a word is lit for less than half a second.
  await page.evaluate(() => {
    const seen: string[] = []
    ;(window as unknown as { lit: string[] }).lit = seen
    new MutationObserver(() => {
      const now = [...document.querySelectorAll('.show .said-now')].map((e) => e.textContent).join('+')
      if (now && seen.at(-1) !== now) seen.push(now)
    }).observe(document.querySelector('.show')!, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  })
  await page.getByRole('group', { name: 'Which face did she pick?' }).getByRole('button', { name: /Angry/ }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { lit: string[] }).lit)).toEqual(['मेरा', 'आम', 'कहाँ', 'गया?'])
  await expect(page.locator('.said-now')).toHaveCount(0)
})

test('three boxes, then the count', async ({ page }) => {
  await open(page, '/')
  for (const [figure, face] of [['king', 'Angry'], ['cat', 'Whispering'], ['king', 'Sad']] as const) {
    await page.getByRole('button', { name: `Play the ${figure}'s line` }).click()
    await page.getByRole('group', { name: 'Which face did she pick?' }).getByRole('button', { name: new RegExp(face) }).click()
    await page.getByRole('button', { name: /Next box|How did I do/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'You heard 2 of 3.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Make yours' })).toHaveAttribute('href', '/make')
})

test('keys 1 to 4 pick a face', async ({ page }) => {
  await open(page, '/')
  await page.getByRole('button', { name: "Play the king's line" }).press('Enter')
  await expect(page.getByRole('group', { name: 'Which face did she pick?' }).getByRole('button').first()).toBeEnabled()
  await page.keyboard.press('1')
  await expect(page.getByRole('heading', { name: 'Yes. She picked angry.' })).toBeVisible()
})

test('same three words: a new tap takes over at once', async ({ page }) => {
  const { sounds, playing } = await open(page, '/')
  const faces = page.getByRole('group', { name: 'Say it with this face' })
  let n = 0
  for (const f of ['Angry', 'Sad', 'Laughing', 'Whispering']) {
    await faces.getByRole('button', { name: new RegExp(f) }).click()
    await expect.poll(sounds).toBe(++n)
  }
  await expect.poll(playing).toBe(1)
  await expect(faces.getByRole('button', { name: /Whispering/ })).toHaveAttribute('aria-pressed', 'true')
})

test('nothing sticks out sideways', async ({ page }) => {
  await open(page, '/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('every page is sent with its security headers', async ({ request }) => {
  for (const path of ['/', '/make', '/results', '/c/aaaaaaaaaaaaaaaaaaaaaa']) {
    const headers = (await request.get(path)).headers()
    expect(headers['content-security-policy'], path).toContain("script-src 'self'")
    expect(headers['permissions-policy'], path).toContain('microphone=(self)')
    expect(headers['referrer-policy'], path).toBe('no-referrer')
  }
  expect((await request.get('/c/aaaaaaaaaaaaaaaaaaaaaa')).headers()['x-robots-tag']).toBe('noindex')
})
