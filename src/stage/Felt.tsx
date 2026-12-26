import type { Drawing, Face, Point } from '../../shared/types.ts'
import type { Playing } from '../sound.ts'
import { Performer } from './Performer.tsx'
import { useBody } from './useBody.ts'

/** A finished drawing whose feeling is known: a ready one stands in the body of that feeling. */
export function Felt({ drawing, mouth, face, ...rest }: { drawing: Drawing; mouth?: Point | undefined; face: Face | null; playing: Playing | null; atOnce?: boolean; tiny?: boolean; printed?: boolean }) {
  return <Performer {...useBody(drawing, mouth, face)} face={face} {...rest} />
}
