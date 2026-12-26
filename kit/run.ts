// A blind listening test for any voice that is meant to carry a feeling. See kit/README.md.
import { mkdirSync, readFileSync } from 'node:fs'
import { asText, readLines, report } from './listening.ts'
import { make, unfit } from './make.ts'
import { Folder, open, pages } from './serve.ts'

const HELP = `node kit/run.ts make <lines.csv>      makes two clips of every line, with a feeling and without
node kit/run.ts serve <lines.csv>     opens the blind test for the phones in the room
node kit/run.ts report <lines.csv>    counts the answers. --mark 0.7 sets a stricter rule`

const [command, csv] = process.argv.slice(2)
const stop = (say: string): never => {
  console.error(say)
  process.exit(1)
}
const option = (name: string, or: number, most: number): number => {
  const i = process.argv.indexOf(`--${name}`)
  const v = i < 0 ? or : Number(process.argv[i + 1])
  return v > 0 && v <= most ? v : stop(`--${name} needs a number up to ${most}, such as ${or}.`)
}

if (!csv || !['make', 'serve', 'report'].includes(command ?? '')) stop(HELP)
try {
  const lines = readLines(readFileSync(csv!, 'utf8'))
  const folder = new Folder(csv!.replace(/\.csv$/i, '') + '.test')
  mkdirSync(folder.dir, { recursive: true })
  if (command === 'make') {
    const wrong = unfit(lines)
    if (wrong.length) stop(wrong.join('\n'))
    const { clean, latestModel, studio } = await import('../scripts/studio.ts')
    const t = studio()
    if (!latestModel) console.log('No EXPRESSIVE_TTS_MODEL in .env, so the feeling comes from speed, pitch and loudness only.\n')
    const failed = await make(t, latestModel, lines, folder, (s) => console.log(clean(s)))
    if (failed.length) stop(`\n${failed.length} clips are missing: ${failed.join(', ')}. Run the same command again. What is there stays.`)
    console.log(`\nBoth clips of all ${lines.length} lines are in ${folder.dir}. Listen to them, then run: node kit/run.ts serve ${csv}`)
  } else if (command === 'serve') {
    const missing = folder.missing(lines)
    if (missing.length) stop(`These clips are missing in ${folder.dir}: ${missing.join(', ')}.\nMake them with "make", or put your own there, named like a1.a.mp3 (with the feeling) and a1.b.mp3 (without).`)
    const { addresses } = await open(pages(lines, folder), option('port', 4180, 65_500))
    console.log(`The test is open. On this computer: ${addresses[0]}\nOn phones in the same Wi-Fi:       ${addresses.slice(1).join('  ') || 'no network found'}\n\nStop with Ctrl+C. Answers are saved as they come in.`)
  } else {
    const mark = option('mark', 0.6, 1)
    console.log(asText(report(lines, folder.seats(), folder.answers(), mark), mark))
  }
} catch (e) {
  stop(e instanceof Error ? e.message : String(e))
}
