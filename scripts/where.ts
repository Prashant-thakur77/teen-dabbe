// Finds the line where each Sarvam product is used, for the pages that name it.
import { readFileSync, writeFileSync } from 'node:fs'
import { ROWS } from '../shared/crew.ts'

export const at = (path: string) => new URL(`../${path}`, import.meta.url)

export function where(): Record<string, number> {
  return Object.fromEntries(
    ROWS.map(({ id, file, find }) => {
      const hits = readFileSync(at(file), 'utf8').split('\n').flatMap((l, i) => (l.includes(find) ? [i + 1] : []))
      if (hits.length !== 1) throw new Error(`"${find}" is ${hits.length} times in ${file}. It has to be there once.`)
      return [id, hits[0]!]
    }),
  )
}
export const saveWhere = (): void => writeFileSync(at('shared/where.json'), JSON.stringify(where(), null, 1) + '\n')
