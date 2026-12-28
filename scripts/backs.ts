// Reads every marked translation back into her language twice over: with Sarvam 105B for both tries, and with an open model for the second.
// About 1,900 calls. Rows go to docs/evidence/back.json.
import { readFileSync, writeFileSync } from 'node:fs'
import { readBacks, type BackRow } from '../shared/backs.ts'
import type { Lang } from '../shared/types.ts'
import { readBack } from '../worker/dubhashi.ts'
import { at, studio } from './studio.ts'

type Tried = { by: string; line: string; passed: boolean }
type Carried = { id: string; from: Lang; to: Lang; line: string; tried: Tried[] }
type Marks = { id: string } & Record<string, boolean>
const load = <T>(name: string): T[] => {
  const file = JSON.parse(readFileSync(at(`docs/evidence/${name}.json`), 'utf8')) as T[] | { rows: T[] }
  return Array.isArray(file) ? file : file.rows
}

const t = studio()
const jobs = [['2', 'carry-second'], ['3', 'carry-third'], ['4', 'carry']].flatMap(([run, name]) => {
  const marks = new Map(load<Marks>(`${name}-marks`).map((m) => [m.id, m]))
  return load<Carried>(name!).flatMap(({ id, from, to, line, tried }) =>
    tried.filter((x) => x.line).map((x) => ({ id: `${run}-${id}`, by: x.by, from, to, right: marks.get(id)![x.by]!, his: x.line, hers: line, passed: x.passed })))
})
const rows: BackRow[] = []
for (let i = 0; i < jobs.length; i += 5) {
  rows.push(...await Promise.all(jobs.slice(i, i + 5).map(async ({ hers, passed, ...job }): Promise<BackRow> => {
    const same = await readBack(t, job.his, job.to, job.from, hers, passed, 'sarvam-105b')
    const other = await readBack(t, job.his, job.to, job.from, hers, passed)
    return { ...job, same: same ?? null, other: other ?? null }
  })))
}
writeFileSync(at('docs/evidence/back.json'), `{\n "ran": "${new Date().toISOString().slice(0, 10)}",\n "rows": [\n${rows.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n ]\n}\n`)
const { same, other } = readBacks(rows)
console.log(`Right translations with a reading: ${same.right.right} with the same reader twice, ${other.right.right} with another one, of ${same.right.total}.`)
