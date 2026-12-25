// Copies the raw guesses of a listening test from the live site into docs/evidence. `node scripts/pull-panel.ts a https://...`
import { writeFileSync } from 'node:fs'
import { readPanel, type PanelRow } from '../shared/evidence.ts'
import { at, setting } from './studio.ts'

const [panel, site] = process.argv.slice(2)
if (!panel || !site) {
  console.log('Usage: node scripts/pull-panel.ts <test name> <site address>')
  process.exit(1)
}
const res = await fetch(new URL(`/api/listen/${panel}/export`, site), { headers: { 'x-panel-key': setting('PANEL_KEY') } })
if (!res.ok) {
  console.log(`The site answered ${res.status}.`)
  process.exit(1)
}
const { rows } = (await res.json()) as { rows: PanelRow[] }
writeFileSync(at('docs/evidence/listening.json'), JSON.stringify({ test: panel, ran: new Date().toISOString().slice(0, 10), rows }, null, 1) + '\n')
const p = readPanel(rows)
console.log(`${rows.length} guesses, ${p.listeners} finished listeners, ${p.deciding.listeners} of 10 deciding seats: ${p.deciding.verdict}`)
