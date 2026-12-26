import type { Face, Point } from '../../shared/types.ts'
import { DUSK, SKIN } from './faceArt.ts'
import { FaceIcon } from './faces.tsx'

/** The page takes the colour of the feeling, from the drawing outwards. */
export const Mood = ({ face }: { face: Face | null }) => face && <span key={face} className="mood" style={{ '--skin': SKIN[face], '--dusk': DUSK[face] } as React.CSSProperties} aria-hidden="true" />

/** The face she picked, pressed onto the drawing like a stamp. The words beside it say the same. */
export const Stamp = ({ face }: { face: Face | null }) => face && <span key={face} className="stamp" aria-hidden="true"><FaceIcon face={face} /></span>

/** The feeling bursts out of the figure's mouth and fills its box. The rays stay pale, so every crayon can still be seen. */
export const Burst = ({ face, mouth = { x: 500, y: 400 } }: { face: Face | null; mouth?: Point | undefined }) => face && <span key={face} className="burst" style={{ '--skin': SKIN[face], '--x': `${mouth.x / 10}%`, '--y': `${mouth.y / 10}%` } as React.CSSProperties} aria-hidden="true" />

/** A line set the way it was said. A long one is set smaller. */
export const asSaid = (face: Face | null, line: string): string => `acts said-so${face ? ` as-${face}` : ''}${line.length > 60 ? ' longest' : line.length > 28 ? ' long' : ''}`
