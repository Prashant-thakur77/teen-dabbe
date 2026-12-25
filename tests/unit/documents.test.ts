import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { claims, DOCUMENTS, fill, withoutFigures } from '../../shared/claims.ts'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(new URL(f, root)))
const pages = tracked.filter((f) => /\.md$|^src\/.*\.tsx?$|^index\.html$|^kit\/page\//.test(f) && !/^(CLAUDE|AGENTS|THIRD_PARTY)/.test(f))

describe('figures in the documents', () => {
  it.each(DOCUMENTS)('%s says what the saved rows say. If not, run: npm run evidence', (file) => {
    expect(fill(read(file))).toBe(read(file))
  })
  it('nobody typed a result into the README by hand', () => {
    expect(withoutFigures(read('README.md')).match(/\d+ (of|out of) \d+|\d+(\.\d+)? ?%/g)).toBeNull()
  })
  it('a test that has not run gives no figure', () => {
    for (const c of claims()) if (!c.ran) expect(c.say).toBe('Not measured yet.')
  })
})

describe('the words we use', () => {
  it('have no long dashes and no emoji', () => {
    const odd = pages.flatMap((f) => (/[\u2014\u{1F300}-\u{1FAFF}]/u.test(read(f)) ? [f] : []))
    expect(odd).toEqual([])
  })
  it('do not boast', () => {
    const boast = /\b(seamless(ly)?|revolutionary|cutting[- ]edge|game[- ]chang\w+|world'?s first|state[- ]of[- ]the[- ]art|leverag\w+|unlock\w* the|empower\w*|delve\w*)\b/i
    expect(pages.filter((f) => boast.test(read(f)))).toEqual([])
  })
  it('point to files that exist', () => {
    const broken = pages.filter((f) => f.endsWith('.md')).flatMap((f) =>
      [...read(f).matchAll(/\]\((?!https?:)([^)#]+)/g)].map((m) => new URL(m[1]!, new URL(f, root))).filter((u) => !existsSync(u)).map((u) => `${f}: ${u.pathname}`),
    )
    expect(broken).toEqual([])
  })
})
