import type { VoiceId } from '../../shared/types.ts'
import { STANDS } from '../../shared/voices.ts'
import { Crayon, type Picture } from '../stage/Crayon.tsx'

/** The head of whoever speaks with this voice, cut out of the whole drawing. */
const head = (voice: VoiceId, x: number, y: number, size: number, ground: string): Picture => ({
  w: size, h: size, ground, floor: [ground, size],
  strokes: STANDS[voice].drawing.strokes.map((s) => ({ ...s, p: s.p.map((n, i) => n - (i % 2 ? y : x)) })),
})
const HEADS: Record<VoiceId, Picture> = {
  raja: head('raja', 285, 92, 440, '#f7dc1b'),
  billi: head('billi', 246, 132, 510, '#8fdacd'),
  dost: head('dost', 128, 236, 500, '#ffb44d'),
  daadi: head('daadi', 288, 160, 424, '#f6b6cd'),
}

/** Who could be speaking, for a child who cannot read the name. */
export const VoiceArt = ({ voice }: { voice: VoiceId }) => <span className="voice-art"><Crayon picture={HEADS[voice]} /></span>
