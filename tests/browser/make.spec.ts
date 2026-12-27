import { expect, test } from '@playwright/test'
import { drawMan, makeBox, pageIsFine, open, touchMouth } from './help.ts'
import { hi } from '../../src/text/hi.ts'
import { en } from '../../src/text/en.ts'
import { ta } from '../../src/text/ta.ts'
import { FACE_WORDS } from '../../src/ui/faceWords.ts'

test('draw, touch, type, pick a face, hear it, and make a comic', async ({ page }) => {
  const { sounds } = await open(page, '/make')
  await pageIsFine(page)
  const story = [['राजा आ गया', 'Angry'], ['आम यहाँ है', 'Whispering'], ['सब लोग बाहर हैं', 'Laughing']] as const
  for (const [line, face] of story) {
    const before = await sounds()
    // While she draws and picks, the paper is hers alone. The feeling comes with the voice.
    await expect(page.locator('.bench-paper .burst, .bench-paper .stamp')).toHaveCount(0)
    await makeBox(page, line, face)
    await expect(page.locator('.bench-paper .burst')).toHaveCount(1)
    await expect(page.locator('.bench-paper .stamp')).toHaveCount(1)
    await expect.poll(sounds).toBeGreaterThan(before)
    await pageIsFine(page)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Three boxes. Your comic.' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Three boxes. Your comic.' })).toBeVisible()
  await pageIsFine(page)
  // A small finger may start a new comic by mistake. The finished one waits above the empty paper.
  await page.getByRole('button', { name: 'Start a new comic' }).click()
  const back = page.getByRole('button', { name: 'Undo. Three boxes. Your comic.' })
  await expect(back.locator('.tile canvas')).toHaveCount(3)
  await pageIsFine(page)
  await back.click()
  await expect(page.getByRole('heading', { name: 'Three boxes. Your comic.' })).toBeVisible()
  await expect(page.locator('.strip figure')).toHaveCount(3)
  // Once she draws the next one, it steps aside, and the paper stays where it was.
  await page.getByRole('button', { name: 'Start a new comic' }).click()
  const top = async () => (await page.locator('.board').boundingBox())!.y + (await page.evaluate(() => scrollY))
  const was = await top()
  await drawMan(page)
  await expect(back).toBeHidden()
  expect(await top()).toBe(was)
})

test('Hunkara asks one question about her story, and says who wrote it', async ({ page }) => {
  const { sounds } = await open(page, '/make')
  await expect(page.locator('.hunkara')).toHaveCount(0)
  await makeBox(page, 'राजा आ गया', 'Angry')
  await page.getByRole('button', { name: 'Next box' }).click()
  await expect(page.getByRole('heading', { name: 'फिर राजा का क्या हुआ?' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Then what happens?' })).toHaveCount(0)
  await pageIsFine(page)
  const before = await sounds()
  await page.locator('.hunkara .say').click()
  await expect.poll(sounds).toBeGreaterThan(before)
  // It is hers to answer or not. The question stays after a reload, and no box is filled in for her.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'फिर राजा का क्या हुआ?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeDisabled()
  await makeBox(page, 'आम यहाँ है', 'Sad')
  // Her page keeps to the story. Whoever asks for it sees the work behind the box as well.
  await expect(page.locator('.curtain')).toHaveCount(0)
  await page.goto('/make?curtain')
  await page.getByText('Behind the curtain').click()
  await expect(page.locator('.curtain')).toContainText('Hunkara')
})

test('somebody from the first box comes back in the second with one tap', async ({ page }) => {
  await open(page, '/make')
  await expect(page.getByRole('button', { name: /Bring someone back/ })).toHaveCount(0)
  await makeBox(page, 'राजा आ गया', 'Angry')
  await page.getByRole('button', { name: 'Next box' }).click()
  await pageIsFine(page)
  await page.getByRole('button', { name: 'Bring someone back 1' }).click()
  // She can draw around him first. Where he talks is known, so nobody asks for it again.
  await expect(page.getByLabel('Box 2. Crayons: 5')).toBeVisible()
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await expect(page.getByRole('button', { name: 'Raja' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'This one' }).click()
  await expect(page.getByRole('heading', { name: 'What do they say?' })).toBeVisible()
})

test('with no question to ask, the page keeps its own', async ({ page }) => {
  await open(page, '/make')
  await page.route('**/api/ask', (r) => r.fulfill({ status: 503, json: { error: { code: 'busy', message: 'Busy.' } } }))
  await makeBox(page, 'राजा आ गया', 'Angry')
  await page.getByRole('button', { name: 'Next box' }).click()
  await expect(page.getByRole('heading', { name: 'Then what happens?' })).toBeVisible()
  await expect(page.locator('.hunkara, [role=alert]')).toHaveCount(0)
})

test('a question that comes late never lands in the wrong box', async ({ page }) => {
  await open(page, '/make')
  const about: number[] = []
  let answer = () => {}
  const first = new Promise<void>((go) => (answer = go))
  const clip = { mime: 'audio/wav', b64: 'AAAA' }
  await page.route('**/api/ask', async (r) => {
    const n = (r.request().postDataJSON() as { story: unknown[] }).story.length
    about.push(n)
    if (n === 1) await first
    await r.fulfill({ json: { asked: { line: n === 1 ? 'राजा कहाँ गया?' : 'आम किसने खाया?', lang: 'hi-IN', clip }, trace: [] } })
  })
  await makeBox(page, 'राजा आ गया', 'Angry')
  await page.getByRole('button', { name: 'Next box' }).click()
  // She has already begun box two when the question about box one arrives.
  await drawMan(page)
  const late = page.waitForResponse('**/api/ask')
  answer()
  await late
  await expect(page.locator('.hunkara')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click({ clickCount: 1 })
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('आम यहाँ है')
  await page.getByRole('button', { name: 'These words' }).click()
  await page.getByRole('button', { name: /Sad/ }).click()
  await page.getByRole('button', { name: 'Next box' }).click()
  await expect(page.getByRole('heading', { name: 'आम किसने खाया?' })).toBeVisible()
  await expect(page.getByText('राजा कहाँ गया?')).toHaveCount(0)
  expect(about).toEqual([1, 2])
})

test('a browser that keeps nothing still makes a box', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('shut', 'SecurityError') } }))
  await open(page, '/')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await open(page, '/make')
  await makeBox(page, 'राजा आ गया', 'Angry')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('two quick taps on the microphone are one recording', async ({ page }) => {
  let heard = 0
  await page.route('**/api/hear', (r) => { heard++; return r.fallback() })
  await page.addInitScript(() => {
    // A phone that thinks for a moment before it opens the microphone.
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (c) => { await new Promise((r) => setTimeout(r, 400)); return real(c) }
  })
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Say it', exact: true }).click()
  await page.getByRole('button', { name: "A grown-up's" }).dblclick()
  await expect(page.getByRole('heading', { name: 'Kaan is listening.' })).toBeVisible()
  await page.waitForTimeout(900)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('heading', { name: /Kaan (heard:|is not sure\.)/ })).toBeVisible()
  await page.waitForTimeout(1500)
  expect(heard).toBe(1)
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
  await expect(page.getByText("Say the child's line yourself, just as the child said it.")).toBeVisible()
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
  await expect(page.getByLabel('Box 1. Crayons: 5')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Box 1. Crayons: 4')).toBeVisible()
  await page.getByRole('button', { name: 'Clear this box' }).click()
  // Bare paper asks for a drawing, not for the next step.
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeDisabled()
  await expect(page.getByText('The child holds the crayon.')).toBeVisible()
  // The bin is next to the crayons, so what it took comes back with one tap.
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Box 1. Crayons: 4')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('Box 1. Crayons: 3')).toBeVisible()
})

test('the whole page can be in her language', async ({ page }) => {
  await open(page, '/make')
  await page.getByRole('button', { name: /Show this page in/ }).click()
  await expect(page.getByRole('heading', { name: hi.first })).toBeVisible()
  await pageIsFine(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: hi.first })).toBeVisible()
  await page.getByRole('combobox').selectOption('ta-IN')
  await expect(page.getByRole('heading', { name: ta.first })).toBeVisible()
  await pageIsFine(page)
  await page.getByRole('button', { name: `${ta.borrow} 1` }).click()
  await expect(page.getByRole('button', { name: ta.voices.raja })).toBeVisible()
  await pageIsFine(page)
})

test('with the keyboard alone, a ready drawing speaks', async ({ page }) => {
  await open(page, '/make')
  await page.getByRole('button', { name: 'Use a ready drawing 2' }).press('Enter')
  await page.getByRole('button', { name: 'This one' }).press('Enter')
  await page.getByRole('button', { name: 'Type it' }).press('Enter')
  await page.keyboard.type('आम यहाँ है')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Which face?' })).toBeVisible()
  await page.keyboard.press('4')
  await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
})

test('a line keeps its language when another one is picked later', async ({ page }) => {
  const asked: { line: string; lang: string }[] = []
  page.on('request', (r) => r.url().endsWith('/api/perform') && asked.push(r.postDataJSON() as (typeof asked)[number]))
  await open(page, '/make')
  await page.getByRole('button', { name: 'Use a ready drawing 1' }).click()
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('राजा आ गया')
  await page.getByRole('button', { name: 'These words' }).click()
  await page.getByRole('button', { name: 'Change the words' }).click()
  await page.getByRole('combobox').selectOption('ta-IN')
  await page.getByRole('button', { name: 'These words' }).click()
  await page.getByRole('button', { name: /Angry/ }).click()
  await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
  expect(asked.map((a) => a.lang)).toEqual(['hi-IN'])
})

test('on an English page the faces carry a word of the family\'s own language too', async ({ page }) => {
  await open(page, '/make')
  await page.getByRole('button', { name: 'Use a ready drawing 1' }).click()
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('combobox').selectOption('kn-IN')
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('ರಾಜ ಬಂದ')
  await page.getByRole('button', { name: 'These words' }).click()
  const angry = page.getByRole('button', { name: /Angry/ })
  await expect(angry.locator('.second')).toHaveText(FACE_WORDS['kn-IN'].angry)
  // The label typeface has no Kannada.
  await expect(page.locator('.face .print')).toHaveCount(0)
  await expect(angry).not.toContainText(FACE_WORDS['hi-IN'].angry)
  await pageIsFine(page)
})

test('the back button goes back one step, and leaves the page only from the first', async ({ page }) => {
  await open(page, '/families')
  await page.goto('/make')
  await makeBox(page, 'राजा आ गया', 'Angry')
  await page.getByRole('button', { name: en.nextBox }).click()
  const bench = page.locator('.bench')
  await expect(bench).toHaveAttribute('data-step', 'draw')
  await page.goBack()
  // Box one is finished, and says so. From there it goes back through what was done in it.
  await expect(page.getByRole('heading', { name: en.boxReady.replace('{n}', '1') })).toBeVisible()
  for (const step of ['face', 'say', 'touch', 'draw']) {
    await page.goBack()
    await expect(bench).toHaveAttribute('data-step', step)
  }
  await page.goBack()
  await expect(page).toHaveURL(/families/)
  // Nothing is lost by it.
  await page.goto('/make')
  await expect(page.getByRole('button', { name: 'Done drawing' })).toBeEnabled()
})

test('an Indian keyboard that is still composing a word sends nothing', async ({ page }) => {
  await open(page, '/make')
  await page.getByRole('button', { name: 'Use a ready drawing 1' }).click()
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  const words = page.getByLabel('The words')
  await words.fill('राजा')
  await words.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })
  await expect(words).toBeVisible()
  await words.press('Enter')
  await expect(page.getByRole('button', { name: /Angry/ })).toBeVisible()
})

test('a second tab does not write over the first', async ({ page, context }) => {
  await open(page, '/make')
  await page.getByRole('button', { name: 'Use a ready drawing 1' }).click()
  const second = await context.newPage()
  await second.goto('/make')
  await expect(second.getByRole('heading', { name: 'This comic is open in another tab.' })).toBeVisible()
  await second.getByRole('button', { name: 'Go on here' }).click()
  // The drawing from the first tab is here, and the first tab has let go.
  await expect(second.getByRole('heading', { name: 'What voice?' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'This comic is open in another tab.' })).toBeVisible()
  await second.close()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'What voice?' })).toBeVisible()
})

test('when a second try loses a word, the first one stays and the page says so', async ({ page }) => {
  let n = 0
  await page.route('**/api/perform', async (r) => {
    const reply = await r.fetch()
    const body = (await reply.json()) as { take: { check: { missing: string[]; clean: boolean } } }
    if (n++ === 1) body.take.check = { ...body.take.check, missing: ['राजा'], clean: false }
    await r.fulfill({ response: reply, json: body })
  })
  await open(page, '/make')
  await makeBox(page, 'राजा आ गया', 'Angry')
  await page.getByRole('button', { name: 'Not like that' }).click()
  await page.getByRole('button', { name: 'Wrong feeling' }).click()
  await expect(page.getByText('That try lost a word, so the earlier one stays.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
})

test('a pass in the link raises the limit and leaves the address bar', async ({ page }) => {
  await open(page, '/make#pass=four-mangoes')
  expect(page.url()).toMatch(/\/make$/)
  expect(await page.evaluate(() => localStorage.getItem('td.judge'))).toBe('four-mangoes')
})

test('the page reads its questions aloud, never over another sound, and can be told to stop', async ({ page }) => {
  const said: string[] = []
  page.on('request', (r) => { const m = /\/say\/([\w-]+)\/(\w+)-/.exec(r.url()); if (m) said.push(`${m[1]} ${m[2]}`) })
  const { sounds, playing } = await open(page, '/make')
  await page.getByRole('button', { name: 'Hear this: Draw someone from your story.' }).click()
  await expect.poll(sounds).toBe(1)
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await expect.poll(() => said).toContain('en-IN who')
  await touchMouth(page)
  await expect.poll(() => said).toContain('en-IN voice')
  // A voice she tries takes over from the question.
  await page.getByRole('button', { name: /Billi/ }).click()
  await page.waitForTimeout(500)
  expect(await playing()).toBeLessThanOrEqual(1)

  await page.getByRole('button', { name: 'Read to me' }).click()
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.waitForTimeout(700)
  expect(said).not.toContain('en-IN what')
  // Asked for by hand, it still speaks, now in her language.
  await page.getByRole('button', { name: /Show this page in/ }).click()
  await expect(page.getByRole('heading', { name: hi.what })).toBeVisible()
  await page.locator('.say').click()
  await expect.poll(() => said).toContain('hi-IN what')
})

test('a question that comes late is not read out over the next step', async ({ page }) => {
  const said: string[] = []
  page.on('request', (r) => { const m = /\/say\/([\w-]+)\/(\w+)-/.exec(r.url()); if (m) said.push(`${m[1]} ${m[2]}`) })
  let arrive = () => {}
  const late = new Promise<void>((done) => { arrive = done })
  await page.route(/\/say\/en-IN\/who-/, async (route) => { await late; await route.continue() })
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await expect.poll(() => said).toContain('en-IN who')
  await touchMouth(page)
  arrive()
  await expect.poll(() => said, { timeout: 4000 }).toContain('en-IN voice')
})

test('the page never speaks into an open microphone', async ({ page }) => {
  const { playing } = await open(page, '/make')
  await page.getByRole('button', { name: /Use a ready drawing 1/ }).click()
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Say it' }).click()
  await page.getByRole('button', { name: "A grown-up's" }).click()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await page.waitForTimeout(800)
  expect(await playing()).toBe(0)
})

test('a child who tells that somebody hurts her is asked to tell a grown-up, and the words are gone', async ({ page }) => {
  await page.route('**/api/perform', (r) => r.fulfill({ status: 422, json: { error: { code: 'tell_someone', say: en.tellSomeone, retry: false } } }))
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('चाचा मुझे रोज़ मारते हैं')
  await page.getByRole('button', { name: 'These words' }).click()
  await page.getByRole('button', { name: /Sad/ }).click()
  await expect(page.getByRole('heading', { name: en.tellSomeone })).toBeVisible()
  await expect(page.getByText('1098')).toBeVisible()
  await pageIsFine(page)
  // Nothing of it stays on the phone, where somebody else may look.
  await expect.poll(() => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('चाचा')
  await page.reload()
  await expect(page.getByText('चाचा')).toHaveCount(0)
})

test('words that are half typed are still there after a reload', async ({ page }) => {
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('राजा आ')
  await page.reload()
  await expect(page.getByLabel('The words')).toHaveValue('राजा आ')
})

test('a recording that stays as it is has to pass the watchman first, and no question is asked about a blow', async ({ page }) => {
  const line = 'पापा ने मुझे बेल्ट से मारा'
  const asked: string[] = []
  page.on('request', (r) => { if (r.url().includes('/api/ask')) asked.push(r.postData() ?? '') })
  await page.route('**/api/hear', (r) => r.fulfill({ json: { line, cut: false, sure: false, why: '', apart: [], langHeard: 'hi-IN', trace: [] } }))
  let answer = { status: 422, json: { error: { code: 'tell_someone', say: en.tellSomeone, retry: false } } as object }
  await page.route('**/api/fit', (r) => r.fulfill(answer))
  const tape = async () => {
    await page.getByRole('button', { name: "A grown-up's" }).click()
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Stop' }).click()
    await page.getByRole('button', { name: en.useTape }).click()
  }
  await open(page, '/make')
  await page.getByRole('button', { name: /Use a ready drawing 1/ }).click()
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Say it' }).click()
  await tape()
  await expect(page.getByRole('heading', { name: en.tellSomeone })).toBeVisible()
  await expect(page.getByRole('button', { name: en.useTape })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Next box/ })).toHaveCount(0)
  await pageIsFine(page)
  expect(asked).toEqual([])

  answer = { status: 200, json: { trace: [] } }
  await page.getByRole('button', { name: en.fix }).click()
  await page.getByRole('button', { name: 'Say it' }).click()
  await tape()
  await expect(page.getByRole('button', { name: /Next box/ })).toBeVisible()
})

test('a second tap in a hurry picks no face', async ({ page }) => {
  await open(page, '/make')
  await drawMan(page)
  await page.getByRole('button', { name: 'Done drawing' }).click()
  await touchMouth(page)
  await page.getByRole('button', { name: 'This one' }).click()
  await page.getByRole('button', { name: 'Type it' }).click()
  await page.getByLabel('The words').fill('राजा आ गया')
  // The four faces open where the button was, so the state is read in the moment they appear.
  const early = page.evaluate(() => new Promise<boolean>((done) => {
    new MutationObserver((_, o) => {
      const face = document.querySelector('.bench-panel .face')
      if (face) { o.disconnect(); done(getComputedStyle(face).pointerEvents === 'none') }
    }).observe(document.body, { childList: true, subtree: true })
  }))
  await page.getByRole('button', { name: 'These words' }).click()
  expect(await early).toBe(true)
  await page.getByRole('button', { name: /Angry/ }).click()
  await expect(page.getByRole('heading', { name: 'Raja said it.' })).toBeVisible()
})
