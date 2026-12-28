import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PAGE_HEADERS } from '../../shared/headers.ts'
import { PRODUCTS } from '../../shared/products.ts'
import { misses } from '../../scripts/misses.ts'
import MISSES from '../../shared/misses.json' with { type: 'json' }
import { where } from '../../scripts/where.ts'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(new URL(f, root)))
const texts = tracked.filter((f) => !/\.(mp3|png|jpg|gif|webp|woff2|ico|mp4)$/.test(f)).map((f) => ({ f, text: read(f) }))
const env = existsSync(new URL('.env', root))
  ? Object.fromEntries(read('.env').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]))
  : {}

describe('what is in the repository', () => {
  it('has no secret from .env in any tracked file', () => {
    for (const [name, value] of Object.entries(env)) {
      if (value.length < 6) continue
      expect(texts.filter((t) => t.text.includes(value)).map((t) => t.f), name).toEqual([])
    }
  })
  it('never writes the name of the early-access voice, in any spelling', () => {
    const id = env.EXPRESSIVE_TTS_MODEL?.split(':').pop()
    if (!id) return
    const parts = id.split(/[\s\-:_]+/).map((p) => p.replace(/[^\w]/g, ''))
    const name = new RegExp(`${parts.join('[\\s\\-:_]*')}\\b`, 'i')
    expect(texts.filter((t) => name.test(t.text)).map((t) => t.f)).toEqual([])
  })
  it('keeps private planning, keys and recordings out', () => {
    expect(tracked.filter((f) => /^(hackathon\/|\.env$|\.dev\.vars)|\.wav$/.test(f))).toEqual([])
  })
  it('calls Sarvam from one file only', () => {
    const callers = texts.filter((t) => /^(worker|src|shared|scripts|kit)\//.test(t.f) && t.text.includes('api.sarvam.ai')).map((t) => t.f)
    expect(callers).toEqual(['worker/sarvam.ts'])
  })
})

describe('the products named on the pages', () => {
  it('are at the lines given for them. If not, run: npm run evidence', () => {
    expect(Object.fromEntries(PRODUCTS.map((p) => [p.id, p.line]))).toEqual(where())
  })
  it('are all the products the code calls', () => {
    const calls = new Set(read('worker/sarvam.ts').match(/'(saaras|bulbul|mayura|sarvam-translate|sarvam-prism|sarvam-105b|gemma4)(:[^']+)?'|\/transliterate'|\/v2\/dictate'|\/doc-ai\/v1\/job\/parse'/g)!.map((m) => m.replace(/[':]|v\d.*/g, '')))
    // The latest voice is the one more, because its name is not in the code.
    expect(PRODUCTS).toHaveLength(calls.size + 1)
  })
})

describe('the misses named on the results page', () => {
  it('are the ones in the saved runs. If not, run: npm run evidence', () => {
    expect(MISSES).toEqual(misses())
  })
})

describe('headers', () => {
  it('are the same for static files and for pages from the server', () => {
    const all = read('public/_headers').split('\n/')[0]!
    for (const [name, value] of Object.entries(PAGE_HEADERS)) expect(all).toContain(`  ${name}: ${value}\n`)
  })
})
