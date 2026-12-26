import { useEffect, useState } from 'react'
import type { Posed } from '../../shared/poses.ts'
import { whenCalm } from './calm.ts'

/** The drawings of the sample story once their feeling is known. They come after the first screen, and until then the standing ones are there. */
export function usePoses(): Record<string, Posed> {
  const [poses, setPoses] = useState<Record<string, Posed>>({})
  useEffect(() => whenCalm(() => void import('../../shared/poses.ts').then((m) => setPoses(m.POSED)).catch(() => {})), [])
  return poses
}
