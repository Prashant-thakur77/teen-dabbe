import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { PRINTED } from '../../shared/printed.ts'

test('the label typeface was cut for the words on the page today', () => {
  expect(JSON.parse(readFileSync('src/fonts/holds.json', 'utf8'))).toEqual(PRINTED)
})
