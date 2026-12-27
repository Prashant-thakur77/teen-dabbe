// Real translations: 40 lines nobody had tried, carried across by all three translators, with what the guard said about each.
// `node scripts/crossing.ts` saves docs/evidence/carry.json. `--blind` prints the translations without the guard's answers, for the person who marks them in carry-marks.json.
import { readFileSync, writeFileSync } from 'node:fs'
import type { CarryRow } from '../shared/evidence.ts'
import { inHisLetters } from '../shared/languages.ts'
import type { Lang } from '../shared/types.ts'
import { dubhashiCarries } from '../worker/dubhashi.ts'
import { at, studio, why } from './studio.ts'

const set = JSON.parse(readFileSync(at('docs/evidence/carry-set.json'), 'utf8')) as { id: string; from: Lang; to: Lang; line: string }[]
const t = studio()
const rows: CarryRow[] = []
for (const { id, from, to, line } of set) {
  try {
    const r = await dubhashiCarries(t, line, from, to, 'dost')
    rows.push({
      id, from, to, line, went: r.guard.passed ? r.guard.by : 'none',
      tried: r.tried.map((x) => ({ by: x.guard.by, line: x.line, doubt: x.guard.doubt, passed: x.guard.passed })),
      letters: !r.guard.passed || inHisLetters(r.line, line, to),
    })
    if (process.argv.includes('--blind')) console.log(`${id} ${from.slice(0, 2)}>${to.slice(0, 2)} ${line}\n${r.tried.map((x) => `      ${x.guard.by.padEnd(16)}  ${x.line}`).join('\n')}`)
  } catch (e) {
    console.log(`${id} FAILED ${why(e)}`)
  }
}
writeFileSync(at('docs/evidence/carry.json'), JSON.stringify({ ran: new Date().toISOString().slice(0, 10), rows }, null, 1) + '\n')
console.log(`${rows.length} lines.${process.argv.includes('--blind') ? '' : ` ${rows.filter((r) => r.went !== 'none').length} went across.`}`)
