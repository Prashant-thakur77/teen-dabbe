import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

/** Scripts, styles and the letters of the home page. Other alphabets are kept once somebody has used them. */
const NEEDED = /\.(?:js|css)$|anek-(?:latin|story-hi|story-ta)/

/** Writes `sw.js` with the names of this build's files, so the home page and the drawing board open without the internet. */
export function offline(): Plugin {
  return {
    name: 'teen-dabbe-offline',
    apply: 'build',
    enforce: 'post',
    applyToEnvironment: (e) => e.name === 'client',
    generateBundle(_, bundle) {
      const clips = Object.values((JSON.parse(read('../shared/home-clips.json')) as { files: Record<string, string> }).files)
      const files = ['/', '/icon.svg', '/slide.js', ...Object.keys(bundle).filter((f) => NEEDED.test(f)).map((f) => `/${f}`), ...clips]
      const page = bundle['index.html']
      const version = createHash('sha256')
        .update(files.join())
        .update(page?.type === 'asset' ? page.source : '')
        .digest('hex')
        .slice(0, 12)
      const source = read('./sw.js').replace("'VERSION'", JSON.stringify(version)).replace('[/* FILES */]', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}
