import { bn } from '../src/text/bn.ts'
import { en } from '../src/text/en.ts'
import { gu } from '../src/text/gu.ts'
import { hi } from '../src/text/hi.ts'
import { kn } from '../src/text/kn.ts'
import { ml } from '../src/text/ml.ts'
import { mr } from '../src/text/mr.ts'
import { od } from '../src/text/od.ts'
import { pa } from '../src/text/pa.ts'
import { ta } from '../src/text/ta.ts'
import { te } from '../src/text/te.ts'
import type { Lang } from '../shared/types.ts'

const WORDS: Record<Lang, { hello: string; which: string }> = {
  'en-IN': en, 'hi-IN': hi, 'bn-IN': bn, 'ta-IN': ta, 'te-IN': te, 'gu-IN': gu, 'kn-IN': kn, 'ml-IN': ml, 'mr-IN': mr, 'pa-IN': pa, 'od-IN': od,
}

/** What a chat app shows above a private link, in the language of the one who gets it. It names nobody and gives nothing away. */
export function previewFor(html: string, lang: Lang, origin: string): string {
  const { hello, which } = WORDS[lang]
  const put = (name: string, words: string) => (page: string) =>
    page.replace(new RegExp(`(<meta (?:property|name)="${name}" content=")[^"]*`), (_, start: string) => start + words.replaceAll('"', '&quot;'))
  return [put('og:title', hello), put('og:description', which), put('description', which), put('og:image', `${origin}/share-comic.png`), put('og:image:alt', hello)].reduce((page, step) => step(page), html)
}
