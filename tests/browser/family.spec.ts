import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { drawMan, makeBox, pageIsFine, open, touchMouth } from './help.ts'
import { ta } from '../../src/text/ta.ts'
import { en, type Text } from '../../src/text/en.ts'
import { hi } from '../../src/text/hi.ts'
import { bn } from '../../src/text/bn.ts'
import { gu } from '../../src/text/gu.ts'
import { kn } from '../../src/text/kn.ts'
import { ml } from '../../src/text/ml.ts'
import { mr } from '../../src/text/mr.ts'
import { od } from '../../src/text/od.ts'
import { pa } from '../../src/text/pa.ts'
import { te } from '../../src/text/te.ts'
import { webLang } from '../../shared/languages.ts'
import type { Lang } from '../../shared/types.ts'

const TEXTS: Record<Lang, Text> = { 'en-IN': en, 'hi-IN': hi, 'bn-IN': bn, 'gu-IN': gu, 'kn-IN': kn, 'ml-IN': ml, 'mr-IN': mr, 'od-IN': od, 'pa-IN': pa, 'ta-IN': ta, 'te-IN': te }

const STORY = [['राजा आ गया', 'Angry'], ['आम यहाँ है', 'Whispering'], ['सब लोग बाहर हैं', 'Laughing']] as const

/** How far the ink of what matches stands out from its ground, 1 to 21. */
const readable = (page: Page, what: string) => page.locator(what).evaluate(async (el) => {
  await Promise.all(el.getAnimations().map((a) => a.finished))
  const light = (c: string) => {
    const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const { color, backgroundColor } = getComputedStyle(el)
  const [a, b] = [light(color), light(backgroundColor)].sort((x, y) => y - x)
  return (a! + 0.05) / (b! + 0.05)
})

/** The room between the two words under a box of the last screen, in dots. */
const between = (page: Page, lang: string, one: string, other: string) => page.evaluate(async ([lang, ...words]) => {
  const both = document.querySelector('.both')!.cloneNode(true) as HTMLElement
  both.lang = lang!
  both.querySelectorAll('dt').forEach((dt, i) => { dt.className = ''; dt.textContent = words[i]! })
  document.querySelector('.ending .both')!.after(both)
  await document.fonts.ready
  const [a, b] = [...both.querySelectorAll('dt')].map((dt) => { const r = document.createRange(); r.selectNodeContents(dt); return r.getBoundingClientRect() })
  both.remove()
  return b!.left - a!.right
}, [lang, one, other])

async function makeLink(page: Page): Promise<string> {
  await open(page, '/make')
  for (const [line, face] of STORY) {
    await makeBox(page, line, face)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  // A quick tap is what a child does. It must not open the grown-up's part.
  const gate = page.getByRole('button', { name: en.hold })
  await gate.click()
  await expect(page.getByRole('heading', { name: 'Is every word right?' })).toHaveCount(0)
  await expect(page.getByText(en.holdLonger)).toBeVisible()
  await gate.click({ delay: 1500 })
  // Nothing is missing in any box, so one line says it and the list stays folded.
  await expect(page.locator('.all-words > summary')).toHaveText('Every word is there. None added.')
  await expect(page.locator('.checks').getByText('Every word is there. None added.')).toHaveCount(3)
  // A pale button says what it waits for. No language is guessed for a family.
  await expect(page.getByRole('button', { name: en.makeLink })).toBeDisabled()
  await expect(page.locator('.letter-sheet .env-tongue')).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: en.pickLang })).toBeVisible()
  await page.getByLabel(en.theirLang).selectOption('ta-IN')
  await expect(page.getByRole('button', { name: en.lookFirst })).toBeDisabled()
  await expect(page.getByText(en.tickFirst)).toBeVisible()
  await page.getByLabel("The child's name").fill('Mithi')
  await page.getByLabel('Who is it for?').fill('நானா')
  // The letter beside the form is written while it is filled in.
  const letter = page.locator('.letter-desk .env-front')
  await expect(letter.locator('.env-from')).toHaveText('Mithi')
  await expect(letter.locator('.env-to')).toHaveText('நானா')
  await expect(letter.locator('.env-tongue')).toHaveText('தமிழ்')
  const week = await letter.locator('.env-ends').innerText()
  expect(week).toMatch(/^It ends on \d+ \w+\.$/)
  await page.getByText('30 days').click()
  await expect(letter.locator('.env-ends')).not.toHaveText(week)
  await page.getByText('7 days').click()
  await expect(letter.locator('.env-ends')).toHaveText(week)
  await page.getByLabel('I am the parent or guardian').check()
  await pageIsFine(page)
  await page.locator('.letter-desk .fold-more > summary').click()
  await pageIsFine(page)
  // The parent reads what he will hear, and can put it right, before there is any link.
  await page.getByRole('button', { name: en.lookFirst }).click()
  await expect(page.locator('.looks q[lang=ta-IN]')).toHaveCount(3)
  await pageIsFine(page)
  // One question and one button. What else can be done waits behind three small words.
  await expect(page.getByRole('heading', { name: en.sameStill })).toBeVisible()
  await expect(page.getByRole('button', { name: en.keepHers })).toHaveCount(0)
  await page.getByRole('button', { name: en.yesLink }).click()
  await expect(page.getByRole('heading', { name: 'The link is ready.' })).toBeVisible()
  // The parent reads what will be heard in each box before the letter goes.
  await expect(page.locator('.ready-lines q[lang=ta-IN]')).toHaveCount(3)
  // Her boxes fold into the letter, and the button that sends it is on the first screen.
  await expect(page.locator('.closing .env-fold')).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'Send on WhatsApp' })).toBeInViewport({ ratio: 1 })
  await pageIsFine(page)
  return page.getByLabel('Private link').inputValue()
}

test('a parent says a few words to go with it, in his language, and can change them or leave them out', async ({ page }) => {
  test.setTimeout(90_000)
  await makeLink(page)
  const send = page.getByRole('link', { name: 'Send on WhatsApp' })
  const goes = async () => new URL((await send.getAttribute('href'))!).searchParams.get('text')!
  const plain = await goes()
  await page.getByRole('button', { name: en.note }).click()
  await expect(page.getByText(en.stopsAlone)).toBeVisible()
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: en.stop }).click()
  const field = page.getByLabel(en.noteField)
  await expect(field).toHaveValue('மித்தி இன்னைக்கு ஒரு ராஜா கதை வரைஞ்சிருக்கா.', { timeout: 15_000 })
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute('lang', 'ta-IN')
  // What the parent said, and what stands there now, for one who cannot read his letters.
  await expect(page.locator('.more-say q')).toHaveText(['मिठी ने आज राजा की कहानी बनाई है।', 'मिठी ने आज राजा की एक कहानी बनाई।'])
  await pageIsFine(page)
  // It stands before the line that explains the link, and what the parent changes is what goes.
  expect(await goes()).toMatch(/வரைஞ்சிருக்கா\.\n[^]*https?:/)
  await expect(page.locator('.more-say')).toContainText('Read back into Hindi:')
  await page.evaluate(() => { navigator.clipboard.writeText = (text) => { document.title = text; return Promise.resolve() } })
  await page.getByRole('button', { name: en.copy }).click()
  expect(await page.title()).toContain('வரைஞ்சிருக்கா.')
  await field.fill('நானா, இதைப் பாருங்க.')
  await expect(page.locator('.more-say q')).toHaveCount(1)
  expect(await goes()).toContain('நானா, இதைப் பாருங்க.\n')
  await page.getByRole('button', { name: en.noteOut }).click()
  expect(await goes()).toBe(plain)
  // With no microphone it can be typed.
  await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')) })
  await page.getByRole('button', { name: en.note }).click()
  await expect(page.getByText(en.noMic)).toBeVisible()
  await field.fill('Look, Nana')
  expect(await goes()).toContain('Look, Nana\n')
})

test('she sends it, he guesses in Tamil and draws box four, she guesses his face', async ({ page: hers, browser }) => {
  test.setTimeout(90_000)
  const sentOut: string[] = []
  hers.on('request', (r) => void sentOut.push(r.url(), r.postData() ?? ''))
  const url = await makeLink(hers)
  // The message is in his language.
  await expect(hers.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', new RegExp(encodeURIComponent(ta.hello)))
  await hers.getByRole('link', { name: 'Wait for the guesses' }).click()
  await expect(hers.getByRole('heading', { name: 'Waiting for the first guess.' })).toBeVisible()
  await expect(hers.getByText('Mithi → நானா')).toBeVisible()

  const his = await (await browser.newContext({ viewport: hers.viewportSize() })).newPage()
  const first = his.waitForResponse((r) => r.url().includes('/api/comic/'))
  his.on('request', (r) => void sentOut.push(r.url(), r.postData() ?? ''))
  await open(his, new URL(url).pathname + new URL(url).hash)
  // What his browser receives before a guess names no face, no line and no owner.
  const sent = JSON.stringify((await (await first).json()).boxes.map(({ clip, original, ...rest }: Record<string, unknown>) => ({ ...rest, clip: !!clip, original: !!original })))
  expect(sent).not.toMatch(/angry|whisper|laugh|sad|meant|राजा|ownerKey/)

  await expect(his.getByRole('heading', { name: ta.hello })).toBeVisible()
  await expect(his.getByText('Mithi → நானா')).toBeVisible()
  await pageIsFine(his)
  // A look at his page first. She can try it, and it takes no guess from him. The note is for her, so it is in her language.
  const look = await (async () => {
    const opened = hers.waitForEvent('popup')
    await hers.getByRole('link', { name: 'Open their page yourself' }).click()
    return opened
  })()
  await expect(look.getByRole('note')).toHaveText(en.onlyLook)
  await look.getByRole('button', { name: ta.open }).click()
  await look.locator('.paper').click()
  await look.getByRole('button', { name: ta.faces.sad }).click()
  await expect(look.locator('#step')).toContainText(ta.faces.angry)
  await pageIsFine(look)
  await look.close()

  const stale = await his.context().newPage()
  await open(stale, new URL(url).pathname + new URL(url).hash)
  await stale.getByRole('button', { name: ta.open }).click()
  await stale.locator('.paper').click()
  await expect(stale.getByRole('button', { name: ta.faces.laugh })).toBeEnabled()

  // The letter unfolds into her three boxes, and closes on the first of them by itself.
  await his.getByRole('button', { name: ta.open }).click()
  await expect(his.locator('.opening .env-fold')).toHaveCount(3)
  await expect(his.locator('.envelope')).toHaveCount(0)
  const payoff = his.locator('.burst, .stamp, .mood, [class*="as-"]')
  for (const face of [ta.faces.angry, ta.faces.sad, ta.faces.laugh]) {
    // No colour, no badge and no lettering gives the face away before he answers.
    await expect(payoff).toHaveCount(0)
    await his.locator('.paper').click()
    await expect(payoff).toHaveCount(0)
    if (face === ta.faces.angry) {
      await his.context().setOffline(true)
      await his.getByRole('button', { name: face }).click()
      await expect(his.getByRole('alert')).toContainText(ta.offline)
      await his.context().setOffline(false)
    }
    if (face === ta.faces.sad) {
      // The guess arrives, its answer does not. When he taps again it is still his own guess.
      await his.route('**/guess', async (r) => { await r.fetch(); await r.abort() }, { times: 1 })
      await his.getByRole('button', { name: face }).click()
      await expect(his.getByRole('alert')).toContainText(ta.offline)
    }
    await his.getByRole('button', { name: face }).click()
    await expect(his.locator('#step')).toContainText(ta.faces.angry === face || ta.faces.laugh === face ? 'ஆமாம்' : ta.faces.whisper)
    await expect(his.locator('.burst')).toHaveCount(1)
    await expect(his.locator('.stamp')).toHaveCount(1)
    await pageIsFine(his)
    // Nothing lies over his words, however long they are.
    const [words, on] = await Promise.all(['.said-so', '.bench-panel > .go'].map((q) => his.locator(q).boundingBox()))
    expect(on!.y).toBeGreaterThanOrEqual(words!.y + words!.height)
    await his.getByRole('button', { name: ta.next }).click()
  }
  await expect(his.getByRole('heading', { name: ta.score.replace('{n}', '2').replace('{of}', '3') })).toBeVisible()
  await expect(hers.getByRole('heading', { name: 'All the guesses are in.' })).toBeVisible({ timeout: 15_000 })
  await expect(hers.getByRole('definition').filter({ hasText: 'Sad' })).toHaveCount(1)

  // The same link on another phone. The answers are there, and nobody is told that they guessed wrong.
  const other = await (await browser.newContext({ viewport: hers.viewportSize() })).newPage()
  await open(other, new URL(url).pathname + new URL(url).hash)
  await other.getByRole('button', { name: ta.open }).click()
  await expect(other.getByRole('heading', { name: ta.guessedBefore })).toBeVisible()
  await expect(other.locator('.two-faces')).toContainText(ta.faces.angry)
  await pageIsFine(other)
  await other.close()

  // A second tab of his own that was left open since before he guessed. Another face there gets no "yes": the guess that counts is shown.
  expect(await stale.locator('.face').count()).toBe(4)
  await stale.getByRole('button', { name: ta.faces.laugh }).click()
  await expect(stale.getByRole('heading', { name: ta.guessedBefore })).toBeVisible()
  await expect(stale.locator('.two-faces')).toContainText(ta.faces.angry)
  await stale.close()

  await his.getByRole('button', { name: ta.draw.replace('.', '') }).click()
  // Hunkara has heard the three boxes in his language, and asks him for the fourth.
  await expect(his.getByRole('heading', { name: /பிறகு எங்கே போகும்\?$/ })).toBeVisible()
  // One who never draws can let her figure answer. The paper comes first, so he asks for them.
  await expect(his.getByRole('group', { name: ta.borrow })).toHaveCount(0)
  await his.getByRole('button', { name: ta.borrow }).click()
  await expect(his.getByRole('group', { name: ta.borrow }).getByRole('button', { name: ta.bringBack }).first()).toBeVisible()
  await pageIsFine(his)
  await drawMan(his)
  // A reload in the middle does not lose his drawing.
  await his.reload()
  await his.getByRole('button', { name: ta.draw.replace('.', '') }).click()
  await his.getByRole('button', { name: ta.doneDrawing }).click()
  await touchMouth(his)
  await his.getByRole('button', { name: ta.thisOne }).click()
  await his.getByRole('button', { name: ta.typeIt }).click()
  await his.getByLabel(ta.words, { exact: true }).fill('நான் என்ன சாப்பிடுவேன்')
  await his.getByRole('button', { name: ta.useWords }).click()
  await pageIsFine(his)
  await his.getByRole('button', { name: ta.faces.sad }).click()
  await his.getByRole('button', { name: ta.next }).click()
  // He sees what she will hear before it goes, as her parent saw what he would.
  await expect(his.getByRole('button', { name: ta.send, exact: true })).toHaveCount(0)
  await his.getByRole('button', { name: ta.lookSend }).click()
  await expect(his.locator('.looks q[lang=hi-IN]')).toHaveCount(1)
  await pageIsFine(his)
  // The page is dark in this feeling and the card is white. What a finger rests on can still be read.
  await his.getByRole('button', { name: ta.notRight }).hover()
  expect(await readable(his, '.looks li .quiet:hover')).toBeGreaterThan(4.5)
  await his.getByRole('button', { name: ta.notRight }).click()
  await expect(his.getByRole('button', { name: ta.keepMine })).toBeVisible()
  await his.locator('.looks').getByRole('button', { name: ta.fix }).click()
  await expect(his.getByRole('button', { name: ta.send })).toBeDisabled()
  await his.getByRole('button', { name: ta.asItWas }).click()
  await his.getByRole('button', { name: ta.send }).click()
  await expect(his.getByRole('heading', { name: ta.sent })).toBeVisible()

  await expect(hers.getByRole('heading', { name: 'Box four is here.' })).toBeVisible({ timeout: 15_000 })
  await hers.locator('.paper.tap').click()
  await hers.getByRole('group', { name: 'Which face do you hear?' }).getByRole('button', { name: /Sad/ }).click()
  // The answer stays until she presses on: the face, his words, and the sound again.
  await expect(hers.getByRole('heading', { name: 'Yes! It was: Sad.' })).toBeVisible()
  await expect(hers.getByRole('button', { name: 'Hear it again', exact: true })).toBeVisible()
  await hers.waitForTimeout(400)
  await pageIsFine(hers)
  await hers.getByRole('button', { name: 'See all four' }).click()
  // The ending is the same on both phones: whole, played through, and everybody bows.
  await expect(hers.getByRole('heading', { name: 'The comic is whole. You made it together.' })).toBeVisible()
  await expect(hers.locator('.strip.bow')).toBeVisible({ timeout: 20_000 })
  await expect(his.getByRole('heading', { name: ta.whole })).toBeVisible({ timeout: 15_000 })
  await pageIsFine(his)
  await expect(hers.getByRole('definition').filter({ hasText: 'Sad' })).toHaveCount(3)
  // Without names the two words stand there, and they keep apart in every language.
  for (const [lang, t] of Object.entries(TEXTS)) expect(await between(hers, webLang(lang as Lang), t.picked, t.heardAs), lang).toBeGreaterThan(3)
  await pageIsFine(hers)

  // The same evening every week. The names are in the title of the file, which is made here, and not in the address for a calendar on the web.
  await his.getByRole('button', { name: ta.weekly }).click()
  const [week] = await Promise.all([his.waitForEvent('download'), his.getByRole('link', { name: ta.toCalendar }).click()])
  expect(readFileSync((await week.path())!, 'utf8').replace(/\r\n /g, '')).toContain(`SUMMARY:Mithi → நானா: ${ta.storyTime}`)
  expect(await his.getByRole('link', { name: 'Google Calendar' }).getAttribute('href')).not.toMatch(/Mithi|%E0%AE%A8%E0%AE%BE%E0%AE%A9%E0%AE%BE/)
  await pageIsFine(his)

  await hers.getByRole('button', { name: 'Delete this comic now' }).click()
  await hers.context().setOffline(true)
  await hers.getByRole('button', { name: 'Yes, delete it for good' }).click()
  await expect(hers.getByRole('alert')).toContainText('You are offline')
  await hers.context().setOffline(false)
  await hers.getByRole('button', { name: 'Yes, delete it for good' }).click()
  await expect(hers.getByRole('heading', { name: 'Deleted.' })).toBeVisible()
  // Nothing of it stays in this browser either.
  expect(await hers.evaluate(() => Object.keys(localStorage).filter((k) => /draft|four|comics/.test(k)).map((k) => localStorage.getItem(k)).join())).not.toMatch(/strokes":\[\{|राजा|ownerKey/)
  expect((await hers.request.get(new URL(url).pathname)).status()).toBe(404)
  // He goes on with the story. When the comic is deleted, his copy of its last box goes with the page he had.
  await his.getByRole('button', { name: ta.makeBack }).click()
  await expect(his.locator('.tiles .was')).toHaveCount(1)
  await his.goBack()
  await expect(his.getByRole('heading', { name: ta.ended })).toBeVisible()
  // The names lived in the link and in the two browsers. No request carried them.
  expect(sentOut.length).toBeGreaterThan(20)
  for (const sent of sentOut) expect(sent).not.toMatch(/Mithi|நானா|#[ln]=|WyJNaXRoa/)
})

/** What the last page of a comic leaves for the next one: the two people the other way round, and the story so far. */
const NEXT = {
  lang: 'hi-IN', at: 0, boxes: [{}, {}, {}],
  about: { to: 'ta-IN', back: true, names: { from: 'Nana', to: 'Mithi' }, before: { id: 'gone', lines: [{ line: 'राजा आ गया', face: 'angry' }], last: { strokes: [{ c: 0, w: 13, p: [200, 200, 800, 800] }] } } },
}

test('a grandparent makes one back, and the child who opens it is asked whose voice it is', async ({ page: elder, browser }) => {
  test.setTimeout(90_000)
  await open(elder, '/try')
  await elder.evaluate((next) => { localStorage.setItem('td.draft.v1', JSON.stringify(next)); localStorage.setItem('td.page', 'hers') }, NEXT)
  await elder.goto('/make')
  // The page keeps his language and speaks to a grown-up. The story goes on from the last box, and Hunkara remembers it.
  await expect(elder.locator('.tiles .was')).toHaveCount(1)
  // The box from before and the three new ones all fit next to each other.
  expect(await elder.evaluate(() => Math.max(...[...document.querySelectorAll('.tiles li')].map((x) => x.getBoundingClientRect().right)) <= document.querySelector('main')!.getBoundingClientRect().right + 1)).toBe(true)
  await expect(elder.getByRole('heading', { name: 'फिर राजा का क्या हुआ?' })).toBeVisible()
  await expect(elder.getByText(hi.anyScribble)).toBeVisible()
  for (const [i, [line, face]] of STORY.entries()) {
    await elder.getByRole('button', { name: hi.borrow, exact: true }).click()
    await elder.getByRole('button', { name: `${hi.borrow} 1` }).click()
    await elder.getByRole('button', { name: hi.thisOne }).click()
    await elder.getByRole('button', { name: hi.typeIt }).click()
    await elder.getByLabel(hi.words, { exact: true }).fill(line)
    await elder.getByRole('button', { name: hi.useWords }).click()
    await elder.getByRole('button', { name: hi.faces[({ Angry: 'angry', Whispering: 'whisper', Laughing: 'laugh' } as const)[face]] }).click()
    await elder.getByRole('button', { name: i === 2 ? hi.seeComic : hi.nextBox }).click()
  }
  await elder.getByRole('button', { name: hi.hold }).click({ delay: 1500 })
  await expect(elder.getByLabel(hi.theirName)).toHaveValue('Mithi')
  await expect(elder.getByLabel(hi.theirLang)).toHaveValue('ta-IN')
  // Consent that only a machine has translated can be read in English too.
  await elder.getByText('Read it in English').click()
  await expect(elder.getByText('I am the parent or guardian of this child, or this is my own comic.')).toBeVisible()
  await elder.getByRole('checkbox').first().check()
  await pageIsFine(elder)
  await elder.getByRole('button', { name: hi.lookFirst }).click()
  await elder.getByRole('button', { name: hi.makeLink }).click()
  await expect(elder.getByRole('heading', { name: hi.linkReady })).toBeVisible()
  await elder.getByText(hi.more, { exact: true }).click()
  const url = await elder.getByRole('textbox', { name: hi.privateLink }).inputValue()
  await pageIsFine(elder)

  const child = await (await browser.newContext({ viewport: elder.viewportSize() })).newPage()
  await open(child, new URL(url).pathname + new URL(url).hash)
  await expect(child.getByText('Nana → Mithi')).toBeVisible()
  await child.getByRole('button', { name: ta.open }).click()
  for (const [, face] of STORY) {
    await child.locator('.paper').click()
    await child.getByRole('button', { name: ta.faces[({ Angry: 'angry', Whispering: 'whisper', Laughing: 'laugh' } as const)[face]] }).click()
    await child.getByRole('button', { name: ta.next }).click()
  }
  await child.getByRole('button', { name: ta.draw.replace('.', '') }).click()
  // Somebody from the story stands on the paper, and she may still draw around them.
  await child.getByRole('button', { name: `${ta.bringBack} 1` }).click()
  await child.getByRole('button', { name: ta.doneDrawing }).click()
  await child.getByRole('button', { name: ta.thisOne }).click()
  await child.getByRole('button', { name: ta.sayIt }).click()
  await expect(child.getByRole('heading', { name: ta.whose })).toBeVisible()
})

test('a parent hears what he will hear, puts one line right and keeps another as the child said it', async ({ page }) => {
  await open(page, '/make')
  for (const [line, face] of STORY) {
    await makeBox(page, line, face)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  await page.getByRole('button', { name: en.hold }).click({ delay: 1500 })
  await page.getByLabel(en.theirLang).selectOption('ta-IN')
  await page.getByLabel('I am the parent or guardian').check()
  // The second line stays in Hindi, with the translation that was in doubt.
  let asked = 0
  await page.route('**/api/carry', async (r) => {
    if (++asked !== 2) return r.continue()
    const res = await r.fetch()
    const json = await res.json()
    await r.fulfill({ response: res, json: { ...json, maybe: { line: json.carried.line, unsure: ['आम'] }, back: 'आम इधर है।', others: [], carried: { ...json.carried, take: null, line: 'आम यहाँ है।', guard: { by: 'none', doubt: null, passed: false } } } })
  })
  await page.getByRole('button', { name: en.lookFirst }).click()
  const row = (n: number) => page.locator('.looks li').nth(n - 1)
  // Many parents can judge only her line and what his says in her language, so the two are alike, and larger than his.
  const looks = (part: string) => row(1).locator(part).evaluate((e) => { const { fontSize, fontWeight, color } = getComputedStyle(e); return { size: parseFloat(fontSize), fontWeight, color } })
  await expect(row(1).locator('.reads')).toBeVisible()
  expect(await looks('.reads > span')).toEqual(await looks('.crosses-hers'))
  expect((await looks('.reads > span')).size).toBeGreaterThan((await looks('q')).size)
  // The second one is read back with another word than hers.
  await expect(row(2).locator('.reads mark')).toHaveText(['इधर'])
  await expect(row(2).getByText(en.staysOwn)).toBeVisible()
  await expect(row(2).getByRole('button', { name: en.theVoice })).toHaveCount(0)
  // Nothing went out so far.
  await expect(page.getByRole('heading', { name: en.linkReady })).toHaveCount(0)

  // What was in doubt can be taken as it is, and one who cannot read Tamil sees what it says.
  await expect(row(2).locator('.maybe q[lang=ta-IN]')).toHaveCount(1)
  await expect(row(2).getByText('आम इधर है।')).toBeVisible()
  await expect(row(2).getByText(en.unsureOf.replace('{word}', 'आम'))).toBeVisible()
  await pageIsFine(page)

  await row(2).getByRole('button', { name: en.fix }).click()
  // A change that is half made does not go out without its other half.
  await expect(page.getByRole('button', { name: en.makeLink })).toBeDisabled()
  await expect(page.getByText(en.finishFirst)).toBeVisible()
  const field = page.getByLabel(en.hisLine)
  await expect(field).not.toHaveValue('')
  await expect(field).toHaveAttribute('lang', 'ta-IN')
  await pageIsFine(page)
  await field.fill('மாம்பழம் இங்கே இருக்கு')
  await row(2).getByRole('button', { name: en.useWords }).click()
  await expect(row(2).locator('q')).toHaveText('மாம்பழம் இங்கே இருக்கு.')
  await expect(row(2).getByRole('button', { name: en.theVoice })).toBeVisible()
  await expect(page.getByRole('button', { name: en.makeLink })).toBeEnabled()

  // Typed in English letters, his line is shown in his own before the voice reads it.
  await page.route('**/api/letters', (r) => r.fulfill({ json: { line: 'மாம்பழம் இங்கே இருக்கு', trace: [] } }))
  await row(2).getByRole('button', { name: en.notRight }).click()
  await row(2).getByRole('button', { name: en.fix }).click()
  await field.fill('mambazham inge irukku')
  await row(2).getByRole('button', { name: en.useWords }).click()
  await expect(field).toHaveValue('மாம்பழம் இங்கே இருக்கு')
  await expect(row(2).getByText(en.isIt)).toBeVisible()
  await row(2).getByRole('button', { name: en.useWords }).click()
  await expect(field).toHaveCount(0)

  await row(1).getByRole('button', { name: en.notRight }).click()
  await row(1).getByRole('button', { name: en.keepHers }).click()
  await expect(row(1).locator('q')).toHaveCount(0)
  // The parent wished it, so the page does not speak of doubt.
  await expect(row(1).locator('small')).toHaveText('Stays in its own words.')

  // What a child should not hear is stopped here too, and the line from before stays.
  await page.route('**/api/carry', (r) => r.fulfill({ status: 422, json: { error: { code: 'not_for_children', say: 'x', retry: false } } }))
  await row(3).getByRole('button', { name: en.notRight }).click()
  await row(3).getByRole('button', { name: en.fix }).click()
  await page.getByLabel(en.hisLine).fill('வேறு')
  await row(3).getByRole('button', { name: en.useWords }).click()
  await expect(row(3).getByRole('alert')).toBeVisible()
  await row(3).getByRole('button', { name: en.asItWas }).click()
  await expect(row(3).locator('q')).toHaveCount(1)

  await page.getByRole('button', { name: en.makeLink }).click()
  await expect(page.getByRole('heading', { name: en.linkReady })).toBeVisible()
  await expect(page.locator('.ready-lines li').nth(0).locator('q')).toHaveAttribute('lang', 'hi-IN')
  await expect(page.locator('.ready-lines li').nth(1).locator('q')).toHaveText('மாம்பழம் இங்கே இருக்கு.')
})

test('the words under a real recording are seen before the link too, another translation can be taken, and he can read it', async ({ page, browser }) => {
  await page.route('**/api/hear', (r) => r.fulfill({ json: { line: STORY[0]![0], cut: false, sure: false, why: '', apart: [], langHeard: 'hi-IN', trace: [] } }))
  await page.route('**/api/fit', (r) => r.fulfill({ json: { trace: [] } }))
  await open(page, '/make')
  await page.getByRole('button', { name: /Use a ready drawing 1/ }).click()
  await page.getByRole('button', { name: en.thisOne }).click()
  await page.getByRole('button', { name: 'Say it' }).click()
  await page.getByRole('button', { name: "A grown-up's" }).click()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: 'Stop' }).click()
  await page.getByRole('button', { name: en.useTape }).click()
  await page.getByRole('button', { name: /Next box/ }).click()
  for (const [line, face] of STORY.slice(1)) {
    await makeBox(page, line, face)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  await page.getByRole('button', { name: en.hold }).click({ delay: 1500 })
  await page.getByLabel(en.theirLang).selectOption('ta-IN')
  await page.getByLabel('I am the parent or guardian').check()
  // A real recording needs its own yes.
  await expect(page.getByRole('button', { name: en.lookFirst })).toBeDisabled()
  await page.getByLabel('One box plays a real recording.').check()
  await page.route('**/api/carry', async (r) => {
    const { tape, his } = r.request().postDataJSON() as { tape?: boolean; his?: string }
    const res = await r.fetch()
    const json = await res.json()
    // For a recording no voice is asked for, because she is heard herself.
    if (tape) expect(json.carried.take ?? null).toBeNull()
    await r.fulfill({ response: res, json: tape && !his ? { ...json, others: [{ line: 'ராஜா வந்தார்.' }] } : json })
  })
  await page.route('**/api/back', (r) => r.fulfill({ json: { backs: ['राजा आए।'] } }))
  await page.getByRole('button', { name: en.lookFirst }).click()
  const first = page.locator('.looks li').first()
  await expect(first.getByText(en.underTape)).toBeVisible()
  await expect(first.getByRole('button', { name: en.theVoice })).toHaveCount(0)

  await first.getByRole('button', { name: en.notRight }).click()
  await first.getByRole('button', { name: en.otherWays }).click()
  const others = first.getByRole('group', { name: en.otherWays })
  await expect(others.getByText('राजा आए।')).toBeVisible()
  await pageIsFine(page)
  await others.getByRole('button', { name: en.thisOne }).click()
  await expect(others).toHaveCount(0)
  await expect(first.locator('q')).toHaveText('ராஜா வந்தார்.')
  await page.getByRole('button', { name: en.makeLink }).click()
  await expect(page.getByRole('heading', { name: 'The link is ready.' })).toBeVisible()
  const url = new URL(await page.getByLabel('Private link').inputValue())

  // He hears her, and reads what she says in his own language. There is nothing to guess.
  const his = await (await browser.newContext({ viewport: page.viewportSize() })).newPage()
  await open(his, url.pathname + url.hash)
  await his.getByRole('button', { name: ta.open }).click()
  await expect(his.getByText('ராஜா வந்தார்.')).toBeVisible()
  await expect(his.getByRole('button', { name: ta.faces.angry })).toHaveCount(0)
  await pageIsFine(his)
  await his.screenshot({ path: test.info().outputPath('tape-his.png') })
  await his.getByRole('button', { name: ta.next }).click()
  for (const face of [ta.faces.whisper, ta.faces.laugh]) {
    await his.locator('.paper').click()
    await his.getByRole('button', { name: face }).click()
    await his.getByRole('button', { name: ta.next }).click()
  }
  // Her own page shows all three boxes, and under the recording stands what she said.
  await page.getByRole('link', { name: 'Wait for the guesses' }).click()
  await expect(page.getByRole('heading', { name: 'All the guesses are in.' })).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.strip figure').first()).toContainText('राजा आ गया')
  await pageIsFine(page)
  await page.screenshot({ path: test.info().outputPath('tape-end.png'), fullPage: true })
})

test('a recording that is lost on a reload is said to be lost, and a comic with no face to guess waits for box four', async ({ page }) => {
  await page.route('**/api/hear', (r) => r.fulfill({ json: { line: STORY[0]![0], cut: false, sure: false, why: '', apart: [], langHeard: 'hi-IN', trace: [] } }))
  await page.route('**/api/fit', (r) => r.fulfill({ json: { trace: [] } }))
  const record = async () => {
    await page.getByRole('button', { name: "A grown-up's" }).click()
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Stop' }).click()
    await page.getByRole('button', { name: en.useTape }).click()
    await expect(page.getByRole('button', { name: /Next box/ })).toBeVisible()
  }
  await open(page, '/make')
  await page.getByRole('button', { name: /Use a ready drawing 1/ }).click()
  await page.getByRole('button', { name: en.thisOne }).click()
  await page.getByRole('button', { name: 'Say it' }).click()
  await record()
  await page.reload()
  await expect(page.getByText(en.tapeLost)).toBeVisible()
  await expect(page.getByRole('textbox', { name: en.words })).toHaveValue(STORY[0]![0])
  await pageIsFine(page)
  await page.getByRole('button', { name: en.sayInstead }).click()
  await record()
  await page.getByRole('button', { name: /Next box/ }).click()
  // A silent box needs no look at it, so the page goes on by itself.
  for (let box = 2; box <= 3; box++) {
    await page.getByRole('button', { name: /Use a ready drawing 1/ }).click()
    await page.getByRole('button', { name: en.thisOne }).click()
    await page.getByRole('button', { name: en.nobody }).click()
  }
  await page.getByRole('button', { name: en.hold }).click({ delay: 1500 })
  await page.getByLabel(en.theirLang).selectOption('hi-IN')
  await expect(page.getByText(en.noFaces)).toBeVisible()
  await page.getByLabel('I am the parent or guardian').check()
  await page.getByLabel('One box plays a real recording.').check()
  await page.getByRole('button', { name: en.makeLink }).click()
  await page.getByRole('link', { name: 'Wait for the guesses' }).click()
  await expect(page.getByRole('heading', { name: en.nowFour })).toBeVisible()
  await expect(page.getByText(en.waiting)).toHaveCount(0)
  await pageIsFine(page)
})
