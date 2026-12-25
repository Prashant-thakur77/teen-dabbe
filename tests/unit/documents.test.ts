import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '../../src/text/en.ts'
import { claims, DOCUMENTS, fill, OUTSIDE, withoutFigures } from '../../shared/claims.ts'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(new URL(f, root)))
const pages = tracked.filter((f) => /\.md$|^src\/.*\.tsx?$|^index\.html$|^kit\/page\//.test(f) && !/^(CLAUDE|AGENTS|THIRD_PARTY)/.test(f))

describe('figures in the documents', () => {
  it.each(DOCUMENTS)('%s says what the saved rows say. If not, run: npm run evidence', (file) => {
    expect(fill(read(file))).toBe(read(file))
  })
  it('nobody typed a result into the README by hand', () => {
    const text = withoutFigures(read('README.md'))
    // A figure somebody else measured may stand there, with its link.
    const theirs = new Set(OUTSIDE.filter((o) => text.includes(o.link)).flatMap((o) => o.figures))
    expect((text.match(/\d+ (of|out of) \d+|\d+(\.\d+)? ?%/g) ?? []).filter((f) => !theirs.has(f))).toEqual([])
  })
  it('no table was left empty', () => {
    for (const d of DOCUMENTS) expect(read(d), d).not.toMatch(/<!-- figures:\w+ -->\n+<!-- end -->/)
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

/** Flesch-Kincaid grade: the school year that can read it. Letters are counted, so it is close, not exact. */
function grade(text: string): number {
  const sentences = text.split(/[.!?:]+(?=\s|$)|\n+/).filter((s) => /[a-z]{2}/i.test(s)).length
  const words = text.match(/[a-z']+/gi) ?? []
  const syllables = words.reduce((sum, w) => sum + Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|[^t]ed|[^l]e)$/, '').match(/[aeiouy]{1,2}/g) ?? []).length), 0)
  return 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59
}
const prose = (md: string) => md.replace(/```[\s\S]*?```/g, '').replace(/^\|.*$/gm, '').replace(/`[^`]*`/g, 'it').replace(/\]\([^)]*\)/g, ']').replace(/[#*[\]>]/g, '')

describe('reading level', () => {
  it.each(['README.md', 'docs/EVAL.md', 'kit/README.md'])('%s can be read in school year 8', (file) => {
    expect(grade(prose(read(file)))).toBeLessThanOrEqual(8)
  })
  it('the words on the bench can be read in school year 5', () => {
    const lines = Object.values(en).flatMap((v) => (typeof v === 'string' ? [v.replace(/\{\w+\}/g, 'Raja')] : Object.values(v)))
    expect(grade(lines.join('\n'))).toBeLessThanOrEqual(5)
  })
})
