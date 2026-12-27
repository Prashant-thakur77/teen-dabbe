import { act } from '../../shared/acting.ts'
import { BODIES } from '../../shared/bodies.ts'
import type { Figure } from '../../shared/drawings.ts'
import type { Posed } from '../../shared/poses.ts'
import { NANI, NANI_MOUTH } from '../../shared/nani.ts'
import type { Face, VoiceId } from '../../shared/types.ts'
import { STANDS } from '../../shared/voices.ts'

const FIGURE: Record<VoiceId, Figure | null> = { raja: 'king', billi: 'cat', dost: 'elephant', daadi: null }

/** Whoever speaks with this voice: standing still while the feeling is a secret, and in it with the whole body afterwards. */
export function standing(voice: VoiceId, face: Face | null): Posed & { marks?: number } {
  const figure = FIGURE[voice]
  if (face && !figure) return act(NANI, NANI_MOUTH, face)
  return face && figure ? BODIES[figure][face] : { drawing: STANDS[voice].drawing, mouth: STANDS[voice].mouth }
}
