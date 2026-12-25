// The page text of every language, for the scripts that need all of them at once.
import type { Lang } from '../shared/types.ts'
import { bn } from '../src/text/bn.ts'
import { en, type Text } from '../src/text/en.ts'
import { gu } from '../src/text/gu.ts'
import { hi } from '../src/text/hi.ts'
import { kn } from '../src/text/kn.ts'
import { ml } from '../src/text/ml.ts'
import { mr } from '../src/text/mr.ts'
import { od } from '../src/text/od.ts'
import { pa } from '../src/text/pa.ts'
import { ta } from '../src/text/ta.ts'
import { te } from '../src/text/te.ts'

export const pageText: [Lang, Text][] = [
  ['en-IN', en], ['hi-IN', hi], ['bn-IN', bn], ['gu-IN', gu], ['kn-IN', kn], ['ml-IN', ml], ['mr-IN', mr], ['od-IN', od], ['pa-IN', pa], ['ta-IN', ta], ['te-IN', te],
]
