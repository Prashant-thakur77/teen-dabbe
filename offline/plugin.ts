import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

/** Scripts, styles, the grass, and the letters of the home page and of a line in Hindi. Other alphabets are kept once somebody has used them. */
const NEEDED = /\.(?:js|css|svg)$|anek-(?:latin|story-hi|story-ta)|baloo-2-devanagari/
/** Files from `public/` that every page asks for. */
const OWN = ['/icon.svg', '/slide.js', '/manifest.webmanifest']

/** Files from `public/` keep their names when they change, so what is in them has to count as well. */
const inside = (path: string): Buffer | string => {
  const file = new URL(`../public${path}`, import.meta.url)
  return existsSync(file) ? readFileSync(file) : ''
}

/** Writes `sw.js` with the names of this build's files, so the home page and the drawing board open without the internet. */
export function offline(): Plugin {
  return {
    name: 'teen-dabbe-offline',
    apply: 'build',
    enforce: 'post',
    applyToEnvironment: (e) => e.name === 'client',
    generateBundle(_, bundle) {
      const clips = Object.values((JSON.parse(read('../shared/home-clips.json')) as { files: Record<string, string> }).files)
      const files = ['/', ...OWN, ...Object.keys(bundle).filter((f) => NEEDED.test(f)).map((f) => `/${f}`), ...clips]
      const page = bundle['index.html']
      const all = createHash('sha256').update(files.join()).update(page?.type === 'asset' ? page.source : '')
      for (const path of [...OWN, ...clips]) all.update(inside(path))
      const version = all.digest('hex').slice(0, 12)
      const source = read('./sw.js').replace("'VERSION'", JSON.stringify(version)).replace('[/* FILES */]', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}
