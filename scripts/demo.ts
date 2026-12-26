// Runs the whole app without a key. With saved replies it plays the real voices for the sample lines.
// Without them it hums, so every screen can still be tried.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const saved = new URL('../public/replay/', import.meta.url)
const replies = existsSync(saved) && readdirSync(saved).some((f) => f.endsWith('.json'))
const { standin } = JSON.parse(readFileSync(new URL('../shared/home-clips.json', import.meta.url), 'utf8')) as { standin: boolean }
if (standin) spawnSync(process.execPath, ['scripts/standin-clips.ts', '--if-missing'], { cwd: root, stdio: 'inherit' })
console.log(replies ? 'Replay: real voices, for the sample lines only.' : 'No saved replies here, so new lines are hummed. It is not a voice.')
spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, CLOUDFLARE_INCLUDE_PROCESS_ENV: 'true', [replies ? 'REPLAY' : 'STANDIN']: '1', ...(replies ? { VITE_SAMPLE_LINES: '1' } : {}) },
}).on('exit', (code) => process.exit(code ?? 0))
