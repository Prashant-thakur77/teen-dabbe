import type { Face } from '../../shared/types.ts'
import { SKIN } from './faceArt.ts'
import { FaceIcon } from './faces.tsx'

/** The page takes the colour of the feeling, from the drawing outwards. */
export const Mood = ({ face }: { face: Face | null }) => face && <span key={face} className="mood" style={{ background: `color-mix(in oklab, ${SKIN[face]} 82%, white)` }} aria-hidden="true" />

/** The face she picked, pressed onto the drawing like a stamp. The words beside it say the same. */
export const Stamp = ({ face }: { face: Face | null }) => face && <span key={face} className="stamp" aria-hidden="true"><FaceIcon face={face} /></span>
