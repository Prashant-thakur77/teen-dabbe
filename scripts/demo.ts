// Runs the whole app without a key. With saved replies it plays the real voices for the sample lines.
// Without them it hums, so every screen can still be tried.
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const replies = existsSync(new URL('../public/replay/', import.meta.url))
const { standin } = JSON.parse(readFileSync(new URL('../shared/home-clips.json', import.meta.url), 'utf8')) as { standin: boolean }
if (standin) spawnSync(process.execPath, ['scripts/standin-clips.ts', '--if-missing'], { cwd: root, stdio: 'inherit' })
console.log(replies ? 'Replay: real voices, for the sample lines only.' : 'No saved replies here, so new lines are hummed. It is not a voice.')
spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, CLOUDFLARE_INCLUDE_PROCESS_ENV: 'true', ROUND_SECRET: randomBytes(16).toString('hex'), [replies ? 'REPLAY' : 'STANDIN']: '1' },
}).on('exit', (code) => process.exit(code ?? 0))
