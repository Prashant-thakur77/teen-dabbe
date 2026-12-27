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
  await expect(page.locator('.label').getByText('मेरा आम कहाँ गया?')).toHaveCount(0)
  await expect(page.locator('.label .as-angry')).toHaveCount(0)

  await faces.getByRole('button', { name: /Sad/ }).click()
  await expect(page.getByRole('heading', { name: 'She picked angry. You heard sad.' })).toBeVisible()
  await expect(page.locator('.label').getByText('मेरा आम कहाँ गया?')).toBeVisible()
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

test('on a slow line the faces stay shut until his voice is there', async ({ page }) => {
  let letGo = () => {}
  const held = new Promise<void>((r) => (letGo = r))
  await page.route('**/sample/home/h1*', async (r) => { await held; await r.continue() })
  const { sounds } = await open(page, '/')
  await page.getByRole('button', { name: "Play the king's line" }).click()
  const angry = page.getByRole('group', { name: 'Which face did she pick?' }).getByRole('button', { name: /Angry/ })
  await expect(angry).toBeDisabled()
  await page.waitForTimeout(1500)
  await expect(angry).toBeDisabled()
  expect(await sounds()).toBe(0)
  letGo()
  await expect(angry).toBeEnabled()
  expect(await sounds()).toBe(1)
})

test('a voice that never comes does not hold anybody up', async ({ page }) => {
  await page.clock.install()
  await page.route('**/sample/home/h1*', () => {})
  await open(page, '/')
  await page.getByRole('button', { name: "Play the king's line" }).click()
  await page.clock.fastForward(9000)
  await expect(page.getByText('This clip did not load. Take a guess, or go on.')).toBeVisible()
  await page.getByRole('group', { name: 'Which face did she pick?' }).getByRole('button', { name: /Angry/ }).click()
  await expect(page.getByRole('heading', { name: 'Yes. She picked angry.' })).toBeVisible()
})

test('the words light up one after another while he says them', async ({ page }) => {
  await open(page, '/')
  await page.getByRole('button', { name: "Play the king's line" }).click()
  // Watches from inside the page, because a word is lit for less than half a second.
  await page.evaluate(() => {
    const seen: string[] = []
    ;(window as unknown as { lit: string[] }).lit = seen
    new MutationObserver(() => {
      const now = [...document.querySelectorAll('.label .said-now')].map((e) => e.textContent).join('+')
      if (now && seen.at(-1) !== now) seen.push(now)
    }).observe(document.querySelector('.label')!, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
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
  await expect(page.locator('.label').getByRole('link', { name: 'Make yours' })).toHaveAttribute('href', '/make')
})

test('a button holds still under a pointer on its edge, and a press there counts', async ({ page }) => {
  await open(page, '/')
  const button = page.locator('.label .tap-too')
  const at = (await button.boundingBox())!
  await page.mouse.move(at.x + at.width - 1, at.y + at.height - 1)
  await page.waitForTimeout(400)
  const places = await button.evaluate(async (el) => {
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) {
      await new Promise(requestAnimationFrame)
      seen.add(getComputedStyle(el).transform)
    }
    return seen.size
  })
  expect(places).toBe(1)
  await page.mouse.move(at.x + 2, at.y + 2)
  await page.mouse.down()
  await page.waitForTimeout(250)
  await page.mouse.up()
  await expect(page.getByRole('group', { name: 'Which face did she pick?' })).toBeVisible()
})

test('on a short laptop window the game fits, and keeps its size to the end', async ({ page }) => {
  const height = 650
  await page.setViewportSize({ width: 1366, height })
  await open(page, '/')
  const label = page.locator('.label')
  const fits = async () => {
    const at = (await label.boundingBox())!
    expect(Math.round(at.y)).toBe(14)
    expect(Math.round(at.y + at.height)).toBe(height - 14)
  }
  for (const face of ['Angry', 'Whispering', 'Laughing', 'Sad']) {
    if (face === 'Sad') await page.getByRole('button', { name: 'Open his box' }).click()
    await fits()
    await label.locator('.tap-too').click()
    await page.getByRole('group', { name: /Which face did/ }).getByRole('button', { name: new RegExp(face) }).click()
    await fits()
    await page.getByRole('button', { name: /Next box|How did I do|See all four/ }).click()
  }
  await expect(page.locator('.whole-box')).toHaveCount(4)
  await fits()
})

test('a phone shows both ways in without a scroll: the king, and one of your own', async ({ page }) => {
  for (const [width, height] of [[390, 664], [412, 780], [360, 740]] as const) {
    await page.setViewportSize({ width, height })
    await open(page, '/')
    await expect(page.locator('.label .tap-too')).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('link', { name: 'Make one with your child' }).first()).toBeInViewport({ ratio: .8 })
  }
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
  /** Words that lie outside the part of the label one can see. */
  const cut = () => faces.getByRole('button').evaluateAll((all) => all.flatMap((b) => {
    const at = b.getBoundingClientRect()
    return [...b.querySelectorAll('.word, .king-name b')].filter((w) => { const r = w.getBoundingClientRect(); return r.left < at.left - 1 || r.right > at.right + 1 }).map((w) => w.textContent)
  }))
  let n = 0
  for (const f of ['Angry', 'Sad', 'Laughing', 'Whispering']) {
    await faces.getByRole('button', { name: new RegExp(f) }).click()
    await expect.poll(sounds).toBe(++n)
    await expect.poll(cut).toEqual([])
  }
  await expect.poll(playing).toBe(1)
  await expect(faces.getByRole('button', { name: /Whispering/ })).toHaveAttribute('aria-pressed', 'true')
})

test('the menu opens over the page, holds the keys, and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await open(page, '/')
  await page.getByRole('button', { name: 'Menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu.getByRole('link', { name: 'For families' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'घरवालों के लिए' })).toBeVisible()
  await expect(menu.locator('.tray-figure')).toHaveCount(7)
  await pageIsFine(page)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused()
})

test('a drawing begun at the foot of the page is box one of her comic', async ({ page }) => {
  await open(page, '/')
  const foot = page.getByRole('contentinfo')
  const board = foot.locator('.board')
  await board.scrollIntoViewIfNeeded()
  const box = (await board.boundingBox())!
  await page.mouse.move(box.x + 60, box.y + 60)
  await page.mouse.down()
  await page.mouse.move(box.x + 160, box.y + 130, { steps: 4 })
  await page.mouse.up()
  await foot.getByRole('button', { name: 'This is box one' }).click()
  await expect(page).toHaveURL(/\/make$/)
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeEnabled()

  // A comic somebody is still drawing is never replaced.
  await page.goto('/')
  await board.scrollIntoViewIfNeeded()
  const again = (await board.boundingBox())!
  await page.mouse.move(again.x + 60, again.y + 60)
  await page.mouse.down()
  await page.mouse.move(again.x + 90, again.y + 130, { steps: 4 })
  await page.mouse.up()
  await foot.getByRole('button', { name: 'This is box one' }).click()
  await expect(foot.locator('.scribble .hint')).toContainText('already have a comic')
})

test('a finger that scrolls past the last box leaves no mark, and after a tap it draws', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'Needs a touch screen')
  await open(page, '/')
  const foot = page.getByRole('contentinfo')
  const board = foot.locator('.board')
  const undo = foot.getByRole('button', { name: 'Take back the last line' })
  const touch = await page.context().newCDPSession(page)
  const drag = async (dx: number, dy: number) => {
    const at = (await board.boundingBox())!
    const x = at.x + at.width * 0.3, y = at.y + at.height * 0.75
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let k = 1; k <= 10; k++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * k) / 10, y: y + (dy * k) / 10 }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const down = () => page.evaluate(() => scrollY)
  await board.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const before = await down()
  await drag(4, -120)
  await expect.poll(down).toBeGreaterThan(before + 40)
  await expect(undo).toBeHidden()

  await board.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await board.tap()
  await expect(board).not.toHaveClass(/asleep/)
  const still = await down()
  await drag(40, -120)
  await expect(undo).toBeVisible()
  expect(await down()).toBe(still)

  // Out of sight and back: the box waits for a tap again.
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect(board).toHaveClass(/asleep/)
})

test('whatever is drawn in the last box talks with the face that is picked', async ({ page }) => {
  const { sounds } = await open(page, '/')
  const box = page.getByRole('contentinfo').locator('.scribble')
  const says = box.locator('.scribble-says')
  // Nobody has drawn yet, so the cat steps in.
  await box.getByRole('button', { name: /Whispering/ }).click()
  await expect(says).toHaveText('फिर क्या हुआ?')
  await expect(box.locator('.scribble-ask')).toHaveText('It asks: And then what happened?')
  await expect.poll(sounds).toBe(1)
  const board = box.locator('.board')
  await board.scrollIntoViewIfNeeded()
  const at = (await board.boundingBox())!
  await page.mouse.move(at.x + 60, at.y + 60)
  await page.mouse.down()
  // The box is hers again as soon as she draws.
  await expect(says).toBeHidden()
  await page.mouse.move(at.x + 160, at.y + 130, { steps: 4 })
  await page.mouse.up()
  await box.getByRole('button', { name: /Angry/ }).click()
  await expect(box.locator('.paper')).toHaveAttribute('data-face', 'angry')
  await expect.poll(sounds).toBe(2)
  await box.getByRole('button', { name: 'Take back the last line' }).click()
  await expect(box.getByRole('link', { name: 'Make yours' })).toBeVisible()
  // The keys 1 to 4 belong to the game at the top.
  await page.keyboard.press('1')
  await expect(says).toBeHidden()
  await pageIsFine(page)
})

test('the boxes at the foot of the page say three in one language after another', async ({ page }) => {
  const { sounds } = await open(page, '/')
  const foot = page.locator('.foot-end')
  await expect(foot).toContainText('Teen is three in Hindi')
  await foot.getByRole('button', { name: 'Three in English' }).click()
  await expect(foot.getByRole('status')).toHaveText('Tin. Three in Bengali.')
  await expect.poll(sounds).toBe(1)
  await foot.getByRole('button', { name: 'Three in Hindi' }).click()
  await expect(foot.getByRole('status')).toHaveText('Moodu. Three in Telugu.')
  await expect.poll(sounds).toBe(2)
  // The first box goes on from where it was, past everything the others show.
  await foot.getByRole('button', { name: 'Three in Bengali' }).click()
  await expect(foot.getByRole('status')).toHaveText('Tinn. Three in Punjabi.')
  await expect.poll(sounds).toBe(3)
  await pageIsFine(page)
})

test('the four labels play in his language and in hers', async ({ page }) => {
  const { sounds } = await open(page, '/')
  await page.getByRole('button', { name: 'Hear the elephant' }).click()
  await expect.poll(sounds).toBe(1)
  await expect(page.locator('.card-line [lang^=ta]').last()).toHaveText('இப்போ நான் என்ன சாப்பிடுவேன்?')
  await page.getByRole('button', { name: 'In her Hindi' }).click()
  await expect.poll(sounds).toBe(2)
  // Every label says its line, so the whole story can be read before anybody taps.
  await expect(page.locator('.card-line [lang^=hi]')).toHaveText(['मेरा आम कहाँ गया?', 'आम तो राजा की टोपी में है।', 'अरे, आम तो मेरी टोपी में था!', 'अब मैं क्या खाऊँ?'])
})

test('all four labels stand on the page, and no word leaves its label', async ({ page }) => {
  await open(page, '/')
  await page.locator('.four-cards').scrollIntoViewIfNeeded()
  const wide = page.viewportSize()!.width
  for (const width of wide > 820 ? [821, 1101, 1280, 1440, 1920, 2560] : [wide]) {
    await page.setViewportSize({ width, height: 900 })
    const cards = await page.locator('.four-cards .card-label').evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right] }))
    expect(cards).toHaveLength(4)
    if (width > 1100) expect(cards.filter(([l, r]) => l! < 0 || r! > width), `at ${width}`).toEqual([])
    const out = await page.locator('.card-line').evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 6).map((e) => `${e.textContent} ${e.scrollWidth}/${e.clientWidth} ${e.scrollHeight}/${e.clientHeight}`))
    expect(out, `at ${width}`).toEqual([])
  }
})

test('one line runs through three boxes, and every word of it stays inside its box', async ({ page }) => {
  await open(page, '/')
  await expect(page.locator('.journey .rides')).toHaveText(['मेरा आम कहाँ गया?', 'मेरा आम कहाँ गया?', 'என் மாம்பழம் எங்கே போச்சு?'])
  const wide = page.viewportSize()!.width
  for (const [width, height] of wide > 820 ? [[1440, 900], [1366, 700], [1100, 600], [900, 1100]] as const : [[wide, 844], [360, 640]] as const) {
    await page.setViewportSize({ width, height })
    const out = await page.locator('.journey .step-box').evaluateAll((all) => all.flatMap((b) => {
      const box = b.querySelector('.open-box')!.getBoundingClientRect()
      return [...b.querySelectorAll('.rides .word, .press .hear, .press .icon')].filter((w) => { const r = w.getBoundingClientRect(); return r.left < box.left || r.right > box.right || r.top < box.top - 1 || r.bottom > box.bottom + 1 }).map((w) => w.textContent)
    }))
    expect(out, `at ${width}`).toEqual([])
  }
})

test('on a phone the line joins the three boxes on its way down', async ({ page }) => {
  await open(page, '/')
  const phone = page.viewportSize()!.width < 640
  const road = page.locator('.thread.road path')
  if (!phone) return expect(road).toHaveCount(0)
  await page.locator('.journey').scrollIntoViewIfNeeded()
  await expect.poll(() => road.count()).toBeGreaterThan(3)
  // It starts above the first box's foot and ends in the last box.
  const reach = await page.evaluate(() => {
    const line = document.querySelector('.thread.road')!.getBoundingClientRect(), boxes = [...document.querySelectorAll('.journey .open-box')].map((b) => b.getBoundingClientRect())
    return { top: line.top <= boxes[0]!.bottom, end: line.bottom >= boxes.at(-1)!.top }
  })
  expect(reach).toEqual({ top: true, end: true })
})

test('the lost mango rolls over the kings and is found in his hat', async ({ page }) => {
  const { sounds } = await open(page, '/')
  const mango = page.locator('.rolls-on')
  const at = async (share: number) => {
    await expect(mango).toBeAttached()
    await page.evaluate((s) => scrollTo(0, document.querySelector('.kings')!.getBoundingClientRect().top + scrollY - innerHeight * s), share)
    await page.waitForTimeout(150)
    return (await mango.boundingBox())!
  }
  const [low, high] = [await at(0.8), await at(0.4)]
  expect(high.x).toBeGreaterThan(low.x + 60)
  // It touches the line it rolls on, and it can be asked for.
  const line = (await page.locator('.kings').boundingBox())!.y
  expect(Math.abs(high.y + high.height - line)).toBeLessThan(3)
  await page.mouse.click(high.x + high.width / 2, high.y + high.height / 2)
  await expect.poll(sounds).toBe(1)
  const hat = page.locator('.falls')
  await expect(hat).not.toHaveClass(/seen/)
  await hat.scrollIntoViewIfNeeded()
  await expect(hat).toHaveClass(/seen/)

  // With less motion it lies still, and the hat is never empty.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  const [one, two] = [await at(0.8), await at(0.4)]
  expect(one.x).toBe(two.x)
  expect(one.x + one.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await expect(hat.locator('> span')).toHaveCSS('opacity', '1')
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

test('the squares under the four labels bring a label to the front, by finger and by arrow key', async ({ page }, { project }) => {
  test.skip(project.name !== 'phone', 'On a wide screen all four stand side by side.')
  await open(page, '/')
  const squares = page.getByRole('group', { name: 'Which label is in front' })
  await squares.scrollIntoViewIfNeeded()
  await squares.getByRole('button', { name: 'Label 3 of 4' }).click()
  await expect(squares.locator('[aria-current=true]')).toHaveAccessibleName('Label 3 of 4')
  await expect(page.locator('.four-cards li').nth(2)).toBeInViewport({ ratio: 0.5 })
  await page.keyboard.press('ArrowRight')
  await expect(squares.getByRole('button', { name: 'Label 4 of 4' })).toBeFocused()
  await expect(squares.locator('[aria-current=true]')).toHaveAccessibleName('Label 4 of 4')
})

test('in the middle of a page the bar comes back with the three boxes, and a pointer brings out the name', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'A phone has no pointer.')
  await open(page, '/how')
  const brand = page.locator('.topbar > .brand')
  await expect(brand.locator('.name-in')).toHaveCSS('opacity', '1')
  await page.mouse.move(700, 500)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(60) }
  await page.mouse.wheel(0, -240)
  await expect(page.locator('.topbar')).toHaveClass(/back/)
  await expect(brand.locator('.name-in')).toHaveCSS('opacity', '0')
  await brand.hover()
  await expect(brand.locator('.name-in')).toHaveCSS('opacity', '1')
})

test('in the third box of the evening a drawing gets the face that is tapped, and says its line that way', async ({ page }) => {
  await open(page, '/')
  await page.locator('.tonight').scrollIntoViewIfNeeded()
  const box = page.locator('.picks')
  await box.scrollIntoViewIfNeeded()
  // Nobody has tapped yet, so there is paper and no ink.
  await expect(box.locator('.picks-ink')).toHaveCount(0)
  for (const [name, face] of [['Sad', 'sad'], ['Laughing', 'laugh']] as const) {
    const came = page.waitForRequest((r) => r.url().includes(`b2-${face}`))
    await box.getByRole('button', { name }).click()
    await came
    await expect(box.locator('.picks-ink')).toHaveAttribute('data-face', face)
    await expect(box.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
  }
})
