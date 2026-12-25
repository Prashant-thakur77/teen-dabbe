import { expect, test, type Page } from '@playwright/test'
import { drawMan, makeBox, pageIsFine, open, touchMouth } from './help.ts'
import { ta } from '../../src/text/ta.ts'

const STORY = [['राजा आ गया', 'Angry'], ['आम यहाँ है', 'Whispering'], ['सब लोग बाहर हैं', 'Laughing']] as const

async function makeLink(page: Page): Promise<string> {
  await open(page, '/make')
  for (const [line, face] of STORY) {
    await makeBox(page, line, face)
    await page.getByRole('button', { name: /Next box|See the comic/ }).click()
  }
  // A quick tap is what a child does. It must not open the grown-up's part.
  const gate = page.getByRole('button', { name: /For the grown-up/ })
  await gate.click()
  await expect(page.getByRole('heading', { name: 'Is every word right?' })).toHaveCount(0)
  await gate.click({ delay: 1500 })
  await expect(page.getByText('Every word is there. None added.')).toHaveCount(3)
  await expect(page.getByRole('button', { name: 'Make the link' })).toBeDisabled()
  await page.getByLabel('I am her parent or guardian').check()
  await pageIsFine(page)
  await page.getByRole('button', { name: 'Make the link' }).click()
  await expect(page.getByRole('heading', { name: 'The link is ready.' })).toBeVisible()
  await pageIsFine(page)
  return page.getByLabel('Private link').inputValue()
}

test('she sends it, he guesses in Tamil and draws box four, she guesses his face', async ({ page: hers, browser }) => {
  test.setTimeout(90_000)
  const url = await makeLink(hers)
  // The message is in his language.
  await expect(hers.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', new RegExp(encodeURIComponent(ta.hello)))
  await hers.getByRole('link', { name: 'Wait for his guesses' }).click()
  await expect(hers.getByRole('heading', { name: 'Waiting for his first guess.' })).toBeVisible()

  const his = await (await browser.newContext({ viewport: hers.viewportSize() })).newPage()
  const first = his.waitForResponse((r) => r.url().includes('/api/comic/'))
  await open(his, new URL(url).pathname)
  // What his browser receives before a guess names no face, no line and no owner.
  const sent = JSON.stringify((await (await first).json()).boxes.map(({ clip, original, ...rest }: Record<string, unknown>) => ({ ...rest, clip: !!clip, original: !!original })))
  expect(sent).not.toMatch(/angry|whisper|laugh|sad|meant|राजा|ownerKey/)

  await expect(his.getByRole('heading', { name: ta.hello })).toBeVisible()
  await pageIsFine(his)
  await his.getByRole('button', { name: ta.open }).click()
  for (const face of [ta.faces.angry, ta.faces.sad, ta.faces.laugh]) {
    await his.locator('.paper').click()
    if (face === ta.faces.angry) {
      await his.context().setOffline(true)
      await his.getByRole('button', { name: face }).click()
      await expect(his.getByRole('alert')).toContainText(ta.offline)
      await his.context().setOffline(false)
    }
    await his.getByRole('button', { name: face }).click()
    await expect(his.locator('#step')).toContainText(ta.faces.angry === face || ta.faces.laugh === face ? 'ஆமாம்' : ta.faces.whisper)
    await his.getByRole('button', { name: ta.next }).click()
  }
  await expect(his.getByRole('heading', { name: ta.score.replace('{n}', '2').replace('{of}', '3') })).toBeVisible()
  await expect(hers.getByRole('heading', { name: 'He guessed them all.' })).toBeVisible({ timeout: 15_000 })
  await expect(hers.getByText('He heard sad.')).toBeVisible()

  await his.getByRole('button', { name: ta.draw.replace('.', '') }).click()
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
  await his.getByRole('button', { name: ta.send }).click()
  await expect(his.getByRole('heading', { name: ta.sent })).toBeVisible()

  await expect(hers.getByRole('heading', { name: 'Box four is here.' })).toBeVisible({ timeout: 15_000 })
  await hers.locator('.paper.tap').click()
  await hers.getByRole('group', { name: 'Which face did Grandfather pick?' }).getByRole('button', { name: /Sad/ }).click()
  // The answer stays until she presses on: the face, his words, and the sound again.
  await expect(hers.getByRole('heading', { name: 'Yes! His face was: Sad.' })).toBeVisible()
  await expect(hers.getByRole('button', { name: 'Hear it again' })).toBeVisible()
  await hers.waitForTimeout(400)
  await pageIsFine(hers)
  await hers.getByRole('button', { name: 'See all four' }).click()
  await expect(hers.getByText('He picked sad.')).toBeVisible()
  await pageIsFine(hers)

  await hers.getByRole('button', { name: 'Delete this comic now' }).click()
  await hers.context().setOffline(true)
  await hers.getByRole('button', { name: 'Yes, delete it for good' }).click()
  await expect(hers.getByRole('alert')).toContainText('You are offline')
  await hers.context().setOffline(false)
  await hers.getByRole('button', { name: 'Yes, delete it for good' }).click()
  await expect(hers.getByRole('heading', { name: 'Deleted.' })).toBeVisible()
  await his.reload()
  await expect(his.getByRole('heading', { name: 'This comic has ended and was deleted.' })).toBeVisible()
})
