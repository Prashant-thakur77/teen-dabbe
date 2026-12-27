import { en } from '../../src/text/en.ts'
import { expect, test, type Page } from '@playwright/test'
import { pageIsFine, open } from './help.ts'
import { madePhoto, type Shot } from './made-photo.ts'

const give = (page: Page, photo: Buffer) => page.setInputFiles('input[type=file]', { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: photo })
const chosen = (page: Page) =>
  page.locator('.found li').evaluateAll((all) => all.map((li) => li.querySelector('.face[aria-pressed=true]')?.textContent?.match(/^[A-Z][a-z]+/)?.[0] ?? null))

test('a photo of paper becomes a comic that talks', async ({ page }) => {
  const { sounds } = await open(page, '/paper')
  await pageIsFine(page)
  // Everything the page sends out, by name.
  await page.evaluate(() => {
    const w = window as unknown as { sent: string[][] }
    w.sent = []
    const real = window.fetch
    window.fetch = (to, how) => {
      if (how?.method === 'POST') w.sent.push([String(to), ...(how.body instanceof FormData ? how.body.keys() : ['json'])])
      return real(to, how)
    }
  })
  const sent = () => page.evaluate(() => (window as unknown as { sent: string[][] }).sent)
  await page.getByRole('button', { name: 'try our sample sheet' }).click()
  await expect(page.getByRole('heading', { name: 'Three drawings, straight from the paper.' })).toBeVisible()
  expect(await chosen(page)).toEqual(['Angry', 'Whispering', 'Laughing'])
  // Nothing leaves before somebody asks for the lines to be read. Then only the three lines go.
  expect(await sent()).toEqual([])
  await pageIsFine(page)
  await page.getByRole('button', { name: 'Read the handwriting' }).click()
  await expect(page.getByLabel('Box 1: the words')).toHaveValue('राजा आ गया।')
  await expect(page.getByLabel('Box 3: the words')).toHaveValue('सब लोग बाहर हैं।')
  expect(await sent()).toEqual([['/api/paper', 'lang', 'line-1.png', 'line-2.png', 'line-3.png']])
  await pageIsFine(page)

  await page.getByRole('button', { name: 'Bring them to life' }).click()
  for (let box = 1; box <= 3; box++) {
    await expect(page.getByRole('heading', { name: 'Who is talking? Touch them.' })).toBeVisible()
    const paper = (await page.locator('.touch-layer').boundingBox())!
    await page.locator('.touch-layer').click({ position: { x: paper.width * 0.5, y: paper.height * 0.42 } })
    const before = await sounds()
    // The words and the face came from the paper, so it speaks at once.
    await page.getByRole('button', { name: 'This one' }).click()
    await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
    await expect.poll(sounds).toBeGreaterThan(before)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Three boxes. Your comic.' })).toBeVisible()
  await page.getByRole('button', { name: en.hold }).click({ delay: 1500 })
  await expect(page.getByText('Your words')).toHaveCount(3)
  await page.getByLabel(en.theirLang).selectOption('ta-IN')
  await page.getByLabel('I am the parent or guardian').check()
  await page.getByRole('button', { name: 'See what they will hear' }).click()
  await page.getByRole('button', { name: 'Make the link' }).click()
  await expect(page.getByRole('heading', { name: 'The link is ready.' })).toBeVisible()
  // The cut-outs travel inside the comic, and his page draws them.
  await open(page, `${new URL(await page.getByLabel('Private link').inputValue()).pathname}?as=guest`)
  await expect(page.locator('.hello')).toBeVisible()
})

test('typing the lines works when nobody can read them', async ({ page }) => {
  await page.route('**/api/paper', (r) => r.fulfill({ status: 503, json: { error: { code: 'voice_busy', say: 'Munshi could not read it this time. Type the lines, or try again.', retry: true } } }))
  await open(page, '/paper')
  await page.getByRole('button', { name: 'try our sample sheet' }).click()
  await page.getByRole('button', { name: 'Read the handwriting' }).click()
  await expect(page.getByRole('alert')).toContainText('Type the lines')
  await expect(page.locator('.found .performer')).toHaveCount(3)
  await page.getByLabel('Box 2: the words').fill('आम यहाँ है')
  await page.getByRole('button', { name: 'Bring them to life' }).click()
  await expect(page.getByRole('heading', { name: 'Who is talking? Touch them.' })).toBeVisible()
})

test('what is typed while the lines are read stays, and an old sheet does not come back', async ({ page }) => {
  let answer = () => {}
  const wait = () => new Promise<void>((go) => (answer = go))
  let asked = wait()
  await page.route('**/api/paper', async (r) => {
    await asked
    await r.fulfill({ json: { lines: ['पहली', 'दूसरी', 'तीसरी'], trace: [] } })
  })
  await open(page, '/paper')
  await page.getByRole('button', { name: 'try our sample sheet' }).click()
  await page.getByRole('button', { name: 'Read the handwriting' }).click()
  await page.getByLabel('Box 2: the words').fill('आम यहाँ है')
  await page.getByRole('group', { name: 'The face for box 1' }).getByRole('button', { name: /Sad/ }).click()
  answer()
  await expect(page.getByLabel('Box 1: the words')).toHaveValue('पहली')
  await expect(page.getByLabel('Box 2: the words')).toHaveValue('आम यहाँ है')
  expect((await chosen(page))[0]).toBe('Sad')

  await page.getByRole('button', { name: 'Another photo' }).click()
  await page.getByRole('button', { name: 'try our sample sheet' }).click()
  asked = wait()
  await page.getByRole('button', { name: 'Read the handwriting' }).click()
  await page.getByRole('button', { name: 'Another photo' }).click()
  const late = page.waitForResponse('**/api/paper')
  answer()
  await late
  await expect(page.getByRole('heading', { name: 'Draw it on real paper.' })).toBeVisible()
  await expect(page.locator('.found')).toHaveCount(0)
})

test('a sheet with an empty box and long lines stays inside the page', async ({ page, browser }) => {
  await open(page, '/paper')
  await give(page, await madePhoto(browser, page, { figures: ['king', null, null], lines: [true, false, false], faces: ['angry', null, null] }))
  await expect(page.locator('.found, .alert')).toBeVisible()
  await expect(page.locator('.alert')).toHaveCount(0)
  await pageIsFine(page)
})

/** Every way a phone may see the sheet. Each one must give the same three boxes. */
const GOOD: [string, Shot][] = [
  ['straight from above', {}],
  ['turned a little', { turn: 17, zoom: 0.74 }],
  ['on its side', { turn: 90, zoom: 0.68 }],
  ['on its other side', { turn: -90, zoom: 0.68 }],
  ['upside down', { turn: 180 }],
  ['leaning back', { tilt: [22, 0], zoom: 0.78 }],
  ['leaning to one side', { tilt: [4, -20], zoom: 0.8 }],
  ['a hard shadow across it', { shade: 0.6 }],
  ['yellow lamp light', { lamp: '#ffd27a', shade: 0.25, turn: -6, zoom: 0.8 }],
  ['from far away', { zoom: 0.5, shift: [120, -90] }],
  ['grainy crayon', { grain: true, tilt: [8, 8], turn: 5, zoom: 0.78 }],
]

test('eleven made photos give the same three boxes', async ({ page, browser }, { project }) => {
  test.skip(project.name === 'phone', 'The reading is the same code on both.')
  test.setTimeout(120_000)
  await open(page, '/paper')
  for (const [name, shot] of GOOD) {
    const photo = await madePhoto(browser, page, shot)
    await give(page, photo)
    await expect(page.locator('.found, .alert'), name).toBeVisible()
    expect(await page.locator('.alert').allTextContents(), name).toEqual([])
    expect(await chosen(page), name).toEqual(['Angry', 'Whispering', 'Laughing'])
    await expect(page.locator('.found .performer'), name).toHaveCount(3)
    await expect(page.locator('.strips img'), name).toHaveCount(3)
    await page.getByRole('button', { name: 'Another photo' }).click()
  }
})

test('photos that cannot be used say why', async ({ page, browser }, { project }) => {
  test.skip(project.name === 'phone', 'The reading is the same code on both.')
  await open(page, '/paper')
  const say = async (shot: Shot, words: string) => {
    await give(page, await madePhoto(browser, page, shot))
    await expect(page.getByRole('alert')).toContainText(words)
  }
  await say({ zoom: 1, shift: [110, 0], turn: 4 }, 'corners')
  await say({ strange: true }, 'This is not our sheet.')
  await say({ figures: [null, null, null], faces: [null, null, null], lines: [] }, 'The three boxes on this sheet are empty.')
  await page.setInputFiles('input[type=file]', { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') })
  await expect(page.getByRole('alert')).toContainText('could not be opened')
})

test('what is missing on the paper is asked on the screen', async ({ page, browser }, { project }) => {
  test.skip(project.name === 'phone', 'The reading is the same code on both.')
  await open(page, '/paper')
  await give(page, await madePhoto(browser, page, { figures: ['king', null, 'cat'], faces: [['angry', 'sad'], null, 'laugh'], lines: [true, false, false] }))
  await expect(page.getByRole('heading', { name: '2 of 3 boxes have a drawing.' })).toBeVisible()
  expect(await chosen(page)).toEqual([null, null, 'Laughing'])
  await expect(page.locator('.strips img')).toHaveCount(1)
  await expect(page.getByText('Nothing is drawn here.')).toBeVisible()
  await pageIsFine(page)
})

test('once the sheet is printed, the photo is the next step, also on the next visit', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => {} })
  await open(page, '/paper')
  const print = page.getByRole('button', { name: 'Print the sheet' })
  await expect(print).not.toHaveClass(/white/)
  await print.click()
  await expect(print).toHaveClass(/white/)
  await page.reload()
  await expect(print).toHaveClass(/white/)
  await pageIsFine(page)
})
