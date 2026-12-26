import { expect, test } from '@playwright/test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Folder, open, pages } from '../../kit/serve.ts'
import type { Line } from '../../kit/listening.ts'

/** Two seconds of silence. */
function silence(): Buffer {
  const [rate, bytes] = [8000, 32_000]
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + bytes, 4)
  head.write('WAVEfmt ', 8)
  for (const [at, n] of [[16, 16], [24, rate], [28, rate * 2], [40, bytes]] as const) head.writeUInt32LE(n, at)
  for (const [at, n] of [[20, 1], [22, 1], [32, 2], [34, 16]] as const) head.writeUInt16LE(n, at)
  head.write('data', 36)
  return Buffer.concat([head, Buffer.alloc(bytes)])
}

test('the blind test: the feelings open only after their own line was started', async ({ page }) => {
  const lines: Line[] = ['angry', 'sad', 'bored'].map((feeling, i) => ({ id: `l${i}`, text: 'x', lang: 'hi-IN', feeling, voice: 'v' }))
  const dir = mkdtempSync(join(tmpdir(), 'kit-page-'))
  for (const l of lines) for (const side of ['a', 'b']) writeFileSync(join(dir, `${l.id}.${side}.wav`), silence())
  const folder = new Folder(dir)
  const server = pages(lines, folder)
  try {
    const { addresses } = await open(server, 5400 + Math.floor(Math.random() * 300))
    await page.goto(addresses[0]!)
    await page.locator('[data-understands="1"]').click()
    const feelings = page.locator('#feelings button')
    for (let n = 1; n <= 3; n++) {
      await expect(page.locator('#count')).toHaveText(`Line ${n} of 3`)
      await expect(feelings.first()).toBeDisabled()
      await page.locator('#play').click()
      await expect(feelings.first()).toBeEnabled()
      // Playing it once more and answering at once must not open the next line.
      await page.locator('#play').click()
      await feelings.first().click()
      if (n === 3) break
      await expect(page.locator('#count')).toHaveText(`Line ${n + 1} of 3`)
      await page.waitForTimeout(1000)
      await expect(feelings.first()).toBeDisabled()
      await expect(page.locator('#note')).toHaveText('')
    }
    await expect(page.locator('#end')).toBeVisible()
    expect(folder.answers()).toHaveLength(3)
  } finally {
    server.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
