import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { open, pageIsFine } from './help.ts'

/** How wide each printed word is in the whole typeface, for letters 1000 high. */
const WIDTHS = JSON.parse(readFileSync('tests/browser/widths.json', 'utf8')) as Record<string, Record<string, number>>

test('letters that join in a word are joined, in nine scripts', async ({ page }) => {
  await open(page, '/voices')
  // A cut typeface that lost a joined letter shows its parts side by side, and the word gets wider.
  const wrong = await page.evaluate(async (all) => {
    const pen = document.createElement('canvas').getContext('2d')!
    const out: string[] = []
    for (const [script, words] of Object.entries(all)) {
      const font = script === 'hi' || script === 'ta' ? "400 1000px 'Anek Story'" : "800 1000px 'Anek Ask'"
      await document.fonts.load(font, Object.keys(words).join(''))
      pen.font = font
      for (const [word, wide] of Object.entries(words)) {
        const now = pen.measureText(word).width
        if (Math.abs(now - wide) > 8) out.push(`${script} ${word}: ${Math.round(now)} and not ${wide}`)
      }
    }
    return out
  }, WIDTHS)
  expect(wrong).toEqual([])
})

test('how it works: every check on the page is the real one, and can be tried', async ({ page }) => {
  const { sounds } = await open(page, '/how')
  await expect(page.getByRole('heading', { level: 1, name: 'Follow four words' })).toBeVisible()
  await page.getByRole('button', { name: 'Hear the four words' }).click()
  await expect(page.locator('.how-line .said-now')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hear the four words' })).toBeVisible()
  await pageIsFine(page)

  const ears = page.locator('#ears')
  await expect(ears.getByRole('status')).toContainText('The first ear has आम, the second has नाम')
  await ears.getByRole('button', { name: 'Other spelling' }).click()
  await expect(ears.getByRole('status')).toContainText('They agree')
  await ears.getByRole('textbox').fill('मेरा आम')
  await expect(ears.getByRole('status')).toContainText('The first ear has')
  // An ear holds the end of its strip and never stands on a word, however long the line is.
  for (const line of ['मेरा नाम कहाँ गया?', 'मेरा बहुत बड़ा वाला मीठा आम कहाँ चला गया रे भाई?']) {
    await ears.getByRole('textbox').fill(line)
    expect(await ears.evaluate((e) => {
      const [her, his] = [...e.querySelectorAll('.ear-left, .ear-right')].map((x) => x.getBoundingClientRect())
      const [first, second] = [...e.querySelectorAll('.heard > span')].map((x) => x.getBoundingClientRect())
      return [first!.left - her!.right, his!.left - second!.right].filter((gap) => gap < -2).map(Math.round)
    }), line).toEqual([])
  }

  const watch = page.locator('#fit')
  await watch.getByRole('button', { name: 'Stop it' }).click()
  await expect(watch.getByRole('status')).toContainText('No. Pretend play')
  await watch.getByRole('button', { name: 'Another one' }).click()
  await watch.getByRole('button', { name: 'Stop it' }).click()
  await expect(watch.getByRole('status')).toContainText('Yes. A private detail')

  const king = page.locator('#king')
  await king.getByRole('button', { name: 'Hear him' }).click()
  await expect.poll(sounds).toBe(2)
  await expect(king.getByRole('status')).toContainText('All four words are there')
  await king.getByRole('button', { name: 'आम' }).click()
  await expect(king.getByRole('status')).not.toContainText('All four words are there')

  const locked = page.locator('#locked')
  // The box is shut: neither the picture nor the reply has the face in it before a guess.
  await expect(locked.locator('.lock-box .face-icon')).toHaveCount(0)
  await expect(locked.locator('pre')).not.toContainText('angry')
  await locked.getByRole('button', { name: /Sad/ }).click()
  await expect(locked.locator('.lock-box .face-icon')).toHaveCount(1)
  await expect(locked.getByRole('status')).toContainText('He heard sad. She picked the angry face.')
  await locked.getByText('See the reply his phone gets').click()
  await expect(locked.locator('pre')).toContainText('angry')
  await pageIsFine(page)
})

test('with the keyboard nobody loses their place, and a link to a part of a page arrives there', async ({ page }) => {
  await open(page, '/how')
  const watch = page.locator('#fit')
  await watch.getByRole('button', { name: 'Let it through' }).press('Enter')
  await expect(watch.getByRole('button', { name: 'Another one' })).toBeFocused()
  await page.goto('/families')
  await page.getByRole('button', { name: 'Delete it now' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Back to today' })).toBeFocused()

  for (const [path, title] of [['/builders#calls', 'Which model works when'], ['/try#step-2', /./]] as const) {
    await page.goto(path)
    const part = page.locator(path.slice(path.indexOf('#')))
    await expect(part).toContainText(title)
    await expect.poll(async () => Math.abs((await part.boundingBox())!.y)).toBeLessThan(200)
  }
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

test('the voices: one feeling can be followed along all four rulers', async ({ page }) => {
  await open(page, '/voices')
  const whisper = page.getByRole('group', { name: 'Follow one feeling along the rulers' }).getByRole('button', { name: /Whispering/ })
  await expect(page.locator('.ruler')).toHaveCount(4)
  await whisper.click()
  await expect(whisper).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.rulers .stepped-back')).toHaveCount(12)
  await whisper.click()
  await expect(page.locator('.rulers .stepped-back')).toHaveCount(0)
})

test('on a phone one ruler lies out at a time, and each helper opens its other rows', async ({ page }, info) => {
  const phone = info.project.name === 'phone'
  await open(page, '/voices')
  await expect(page.locator('.ruler:visible')).toHaveCount(phone ? 1 : 4)
  if (phone) {
    const breath = page.getByRole('group', { name: 'Which ruler' }).getByRole('button', { name: 'Breath' })
    await breath.click()
    await expect(breath).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.ruler:visible')).toContainText('Voice or breath')
  }
  await open(page, '/results')
  const ear = page.locator('.knows-band').filter({ hasText: 'The ear' })
  await expect(ear.locator('dt:visible')).toHaveCount(phone ? 1 : 3)
  if (phone) await ear.getByRole('button', { name: 'Two more tests of the ear' }).click()
  await expect(ear.locator('dt:visible')).toHaveCount(3)
  await pageIsFine(page)
})

test('the voices: a recording of a child does not go into the box', async ({ page }) => {
  await open(page, '/voices')
  const tape = page.getByRole('button', { name: 'A recording of your child' })
  for (let i = 0; i < 2; i++) {
    await tape.click()
    await expect(page.getByRole('status').filter({ hasText: 'It comes back.' })).toBeVisible()
  }
  await pageIsFine(page)
})

test('the voices: every feeling has its own road, and he walks the one that is played', async ({ page }) => {
  const { sounds } = await open(page, '/voices')
  const lands = page.getByRole('group', { name: 'Hear it and see its road' }).getByRole('button')
  await lands.first().scrollIntoViewIfNeeded()
  await expect(lands).toHaveCount(5)
  // One milestone at the end of each road, with the seconds that the clip itself takes.
  await expect(page.locator('.stone')).toHaveText(Array(5).fill(/^\d\.\d sec$/))
  const sad = lands.filter({ hasText: 'Sad' })
  const far = () => sad.locator('.walker').evaluate((e) => Number(e.style.getPropertyValue('--far')))
  expect(await far()).toBe(0)
  await sad.click()
  await expect.poll(sounds).toBe(1)
  await expect.poll(far).toBeGreaterThan(0.2)
  await expect(sad.locator('.now')).toHaveCount(1)
  // He gets to the end, and goes home when another king speaks.
  await expect.poll(far).toBe(1)
  await expect(sad.locator('.walker')).toHaveAttribute('data-out', '')
  await lands.filter({ hasText: 'Angry' }).click()
  await expect(sad.locator('.walker')).not.toHaveAttribute('data-out', '')
  await pageIsFine(page)
})

test('for families: what a grown-up says keeps her story going, or ends it', async ({ page }) => {
  await open(page, '/families')
  const evening = page.locator('.evening-play')
  await evening.getByRole('button', { name: 'And then?' }).click()
  await expect(evening.locator('.evening-boxes .on')).toHaveCount(1)
  await expect(page.locator('.evening-her.glad')).toHaveCount(1)
  await evening.getByRole('button', { name: 'What do we learn from this?' }).click()
  await expect(evening.locator('.evening-boxes .on')).toHaveCount(0)
  await expect(page.locator('.evening-her.hurt')).toHaveCount(1)
  await expect(evening.getByRole('status')).toContainText('nobody gets a score')
})

test('for families: the letter ends on the day that was picked, and at once when asked', async ({ page }) => {
  await open(page, '/families')
  await pageIsFine(page)
  const says = page.locator('.letter-says')
  const ahead = page.getByRole('slider', { name: 'Look ahead' })
  await expect(says).toContainText('Today. The link opens the comic.')
  await ahead.fill('6')
  await expect(says).toContainText('The link opens the comic.')
  await ahead.fill('7')
  await expect(says).toContainText('It has deleted itself.')
  await page.getByRole('radio', { name: '30 days' }).check()
  await expect(says).toContainText('The link opens the comic.')
  await page.getByRole('button', { name: 'Delete it now' }).click()
  await expect(says).toContainText('You deleted it.')
  await page.getByRole('button', { name: 'Back to today' }).click()
  await expect(says).toContainText('Today.')

  await page.getByRole('button', { name: 'And then?', exact: true }).click()
  await expect(page.locator('.evening-so')).toContainText('She picks up a crayon.')
  await page.getByRole('button', { name: 'What do we learn from this?' }).click()
  await expect(page.locator('.evening-so')).toContainText('nobody gets a score')

  // Three closed boxes. The lid slides up, the answers lie inside, and on a phone a box stays open until its lid is pushed down. Side by side, the open one takes the room of the others.
  await expect(page.locator('.asked details')).toHaveCount(3)
  await expect(page.locator('.asked details[open]')).toHaveCount(0)
  await expect(page.getByText('What does it cost?')).toBeHidden()
  await page.locator('.asked summary', { hasText: 'Him and the link' }).click()
  await expect(page.getByText('What does it cost?')).toBeVisible()
  await page.locator('.asked summary', { hasText: 'About her' }).click()
  await expect(page.getByText('Does she have to read?')).toBeVisible()
  await expect(page.locator('.asked details[open]')).toHaveCount(page.viewportSize()!.width > 900 ? 1 : 2)
  await pageIsFine(page)
})

test('for families: a story every week goes into their own calendar, and nowhere else', async ({ page }) => {
  await open(page, '/families')
  const asked: string[] = []
  const week = page.locator('.year')
  await week.scrollIntoViewIfNeeded()
  await expect(week.locator('.year-boxes li')).toHaveCount(52)
  await expect(week.locator('.year-says')).toContainText(/^Sunday, .* The first one\./)
  await week.getByRole('radio', { name: 'Wednesday' }).check()
  await expect(week.locator('.year-says')).toContainText(/^Wednesday, /)
  await week.locator('.year-boxes li').nth(1).click()
  await expect(week.locator('.year-says')).toContainText('He begins, and she draws box four.')
  await week.getByLabel('What time?').fill('07:30')

  page.on('request', (r) => void asked.push(r.url()))
  const [file] = await Promise.all([page.waitForEvent('download'), week.getByRole('link', { name: 'Put it in my calendar' }).click()])
  expect(file.suggestedFilename()).toBe('teen-dabbe.ics')
  const text = readFileSync((await file.path())!, 'utf8')
  expect(text).toMatch(/DTSTART:\d{8}T073000\r\n/)
  expect(text).toContain('RRULE:FREQ=WEEKLY;BYDAY=WE;COUNT=52')
  expect(asked.filter((u) => !u.startsWith('blob:'))).toEqual([])
  await expect(week.getByRole('link', { name: 'Google Calendar' })).toHaveAttribute('href', /BYDAY%3DWE/)

  await week.getByLabel('What time?').fill('')
  await expect(week.getByRole('link')).toHaveCount(0)
  await expect(week.locator('.year-boxes li')).toHaveCount(0)
  await pageIsFine(page)
})

test('for builders: a moment opens the boxes of the models it needs, in their order', async ({ page }) => {
  await open(page, '/builders')
  await pageIsFine(page)
  await page.getByRole('slider', { name: 'Pull the plates apart' }).fill('0')
  await expect(page.locator('.plates')).toHaveAttribute('style', /--apart:\s*0/)

  const steps = page.locator('.wires-run li')
  await expect(steps.nth(1)).toContainText("Sarvam's latest TTS model")
  await expect(steps).toHaveCount(3)
  await expect(page.locator('.wires-rest li')).toHaveCount(8)
  await page.getByRole('button', { name: 'She drew on paper' }).click()
  await expect(steps.first()).toContainText('Document AI')
  await page.getByRole('button', { name: 'Somebody types "mera aam"' }).click()
  await expect(steps.first()).toContainText('Transliterate')
  // The strip of paper goes in as Mithi's father typed it, and comes out in Hindi letters.
  await expect(page.locator('.strip-line')).toHaveText('मेरा आम कहाँ गया?')
  await page.getByRole('button', { name: 'It crosses into Tamil' }).click()
  await expect(page.locator('.strip-line')).toHaveText('என் மாம்பழம் எங்கே போச்சு?')
  await expect(page.locator('.strip-line')).toHaveClass(/angry/)
  // Three carry it over at once, and the watchman compares each. The helper on the box is the one whose code makes the call.
  await expect(steps).toHaveCount(9)
  await expect(page.locator('.wires-run [data-who=Dubhashi]')).toHaveCount(4)
  await expect(steps.nth(4)).toContainText('3 calls')
  await page.getByRole('group', { name: 'What a listener sees' }).getByRole('button', { name: 'After' }).click()
  await expect(page.locator('.kit-screens img')).toHaveAttribute('alt', /thank you/)
  await pageIsFine(page)
})

test('the old page is held until the new one is there, and nothing of it is left behind', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // Every state the way from page to page went through, kept across the change of page.
  await page.addInitScript(() => {
    const seen = () => sessionStorage.setItem('way', `${sessionStorage.getItem('way') ?? ''}${location.pathname} ${Object.keys(document.documentElement.dataset).sort().join('+') || 'none'};`)
    new MutationObserver(seen).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-wait', 'data-whole', 'data-back', 'data-past'] })
  })
  await page.goto('/how')
  await page.getByRole('contentinfo').getByRole('link', { name: 'The voices' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /Four voices/ })).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-wait')
  await expect(page.locator('html')).not.toHaveAttribute('data-whole')
  const way = await page.evaluate(() => sessionStorage.getItem('way'))
  expect(way).toContain('/how past;')
  expect(way).toContain('/voices wait+whole;')
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-back')
  await expect(page.locator('html')).not.toHaveAttribute('data-past')
})

test('an address with nothing behind it is a box to draw in', async ({ page }) => {
  const reply = await page.goto('/nothing-here')
  expect(reply?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This box is empty')
  const box = (await page.locator('.missing .board').boundingBox())!
  await page.mouse.move(box.x + 60, box.y + 60)
  await page.mouse.down()
  await page.mouse.move(box.x + 140, box.y + 120, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByText('Draw here')).toBeHidden()
  await pageIsFine(page)
})

test('at the foot of a page somebody from it says a line of their own', async ({ page }) => {
  for (const [path, name, line] of [['/how', /Stay awake!/, 'जागते रहो!'], ['/families', /And then what happened\?/, 'அப்புறம்'], ['/results', /Who else will listen\?/, 'और कौन सुनेगा?'], ['/try', /And then what happened\?/, 'फिर']] as const) {
    const { sounds } = await open(page, path)
    await page.locator('.foot-meadow').getByRole('button', { name }).click()
    await expect.poll(sounds, path).toBeGreaterThan(0)
    await expect(page.locator('.foot-asks'), path).toContainText(line)
  }
})

test('Nani goes home the way the visitor picks, and the ear writes down what they type', async ({ page }) => {
  const { sounds } = await open(page, '/voices')
  await page.getByRole('group', { name: 'How Nani says it' }).getByRole('button', { name: /Sad/ }).click()
  await expect.poll(sounds).toBeGreaterThan(0)
  await expect(page.locator('.w-nani .foot-asks')).toHaveClass(/as-sad/)
  await open(page, '/builders')
  await page.getByLabel('Type two words of Hindi in English letters').fill('raja aa gaya')
  await page.getByRole('button', { name: 'Write it' }).click()
  await expect(page.locator('.ear-wrote b')).toHaveText(/^[\u0900-\u097f ]+$/)
})

test('a box opens under a link of the top menu, with somebody from that page in it', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'A phone has the trays.')
  await open(page, '/how')
  const link = page.locator('.topbar .links').getByRole('link', { name: 'The voices' })
  const box = link.locator('.opens')
  await expect(box).toBeHidden()
  await link.hover()
  await expect(box).toBeVisible()
  await expect(box.locator('canvas')).toBeVisible()
  await expect(box).toHaveText('आवाज़ें')
  await page.mouse.move(5, 600)
  await expect(box).toBeHidden()
  await link.click()
  await expect(page).toHaveURL(/voices/)
})

test('a link in the text is only as wide as its words', async ({ page }) => {
  for (const path of ['/', '/how', '/builders']) {
    await open(page, path)
    const wide = await page.locator('main a:is(.second-way, .read li a)').evaluateAll((all) => all.flatMap((a) => {
      const words = document.createRange()
      words.selectNodeContents(a)
      const over = a.getBoundingClientRect().width - words.getBoundingClientRect().width
      return over > 16 ? [`${a.textContent}: ${Math.round(over)} too wide`] : []
    }))
    expect(wide, path).toEqual([])
  }
})

test('the king at the end of the three steps ticks off what was really done', async ({ page }) => {
  await open(page, '/try')
  const steps = page.getByRole('list', { name: 'Your three steps' })
  await expect(steps.getByRole('link')).toHaveCount(3)
  await page.goto('/?try')
  for (const [who, face] of [['king', 'Angry'], ['cat', 'Sad'], ['king', 'Laughing']]) {
    await page.getByRole('button', { name: new RegExp(`^Play the ${who}`) }).click()
    await page.getByRole('group', { name: /Which face did/ }).getByRole('button', { name: new RegExp(face!) }).click()
    await page.getByRole('button', { name: /Next box|How did I do/ }).click()
  }
  await expect(page.getByRole('button', { name: /Open his box/ })).toBeVisible()
  await page.goto('/try')
  await expect(steps.getByText('Guess a feeling, done')).toBeAttached()
  await expect(steps.getByRole('link')).toHaveCount(2)
})

test('her grandfather draws in the last box before he asks', async ({ page }) => {
  await open(page, '/families')
  const box = page.locator('.last-box')
  await expect(box.locator('canvas')).toHaveCount(0)
  await page.locator('.foot-who').click()
  await expect(box.locator('canvas')).toHaveCount(1)
  await expect(page.locator('.foot-hear')).toHaveText(/Stop/)
})

test('the foot of a page has no link to the page one is on', async ({ page }) => {
  for (const at of ['/voices', '/results']) {
    await open(page, at)
    const ways = page.getByRole('navigation', { name: 'All pages' })
    await expect(ways.locator('a[href="/how"]')).toHaveCount(1)
    await expect(ways.locator(`a[href="${at}"]`)).toHaveCount(0)
  }
})

test('the line about the voices keeps its width at the foot, on every screen in between', async ({ page }) => {
  await open(page, '/how')
  for (const width of [821, 901, 1040, 1200]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.locator('.foot-last > .fine').evaluate((e) => e.clientWidth), `${width}`).toBeGreaterThan(180)
  }
})

test('on a phone lying on its side the crayons and the first button are in the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await open(page, '/make')
  await expect(page.locator('.stick')).toHaveCount(6)
  for (const one of await page.locator('.stick, .bench .crayons .tool').all()) {
    const b = (await one.boundingBox())!
    expect(b.y + b.height).toBeLessThanOrEqual(390)
  }
  await open(page, '/how')
  const hear = (await page.getByRole('button', { name: 'Hear the four words' }).boundingBox())!
  expect(hear.y + hear.height).toBeLessThanOrEqual(390)
})

test('what somebody says at the end of a page stays on the page, on every screen in between', async ({ page }) => {
  for (const at of ['/families', '/builders', '/how']) {
    await open(page, at)
    for (const width of [821, 1024, 1180, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await page.locator('.foot-meadow').scrollIntoViewIfNeeded()
      const b = (await page.locator('.foot-asks').boundingBox())!
      expect(b.x, `${at} ${width}`).toBeGreaterThanOrEqual(0)
      expect(b.x + b.width, `${at} ${width}`).toBeLessThanOrEqual(width)
    }
  }
})

test('at the foot every link stands inside the page, one row for each group on a wide screen', async ({ page }) => {
  for (const at of ['/', '/how', '/builders', '/nope']) {
    await open(page, at)
    for (const width of [1280, 1366, 1440, 1561, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      const room = (await page.locator('.foot-ways').boundingBox())!
      for (const group of await page.locator('.foot-ways > div:not(.foot-make)').all()) {
        const links = await group.locator('a').evaluateAll((all) => all.map((a) => a.getBoundingClientRect()).map((r) => ({ y: Math.round(r.y), right: r.right })))
        expect(new Set(links.map((l) => l.y)).size, `${at} ${width}`).toBe(1)
        expect(Math.max(...links.map((l) => l.right)), `${at} ${width}`).toBeLessThanOrEqual(room.x + room.width + 1)
      }
    }
  }
})
