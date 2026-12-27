import { HOME, HOME_FOUR } from '../../shared/lines.ts'
import type { Figure } from '../../shared/drawings.ts'
import type { Ink } from '../print/Label.tsx'

export const HERO = 'Mithi is five and cannot write yet. Her drawing tells her story out loud.'
export const FIRST_ASK = 'Is this king angry, sad, laughing or whispering?'
export const FIRST_TOLD = 'She says it in Hindi. Her grandfather hears it in Tamil and guesses each feeling.'

/** Her three boxes come first. The fourth is her grandfather's. */
export const BOXES = [...HOME, HOME_FOUR]
export const HERS = HOME.length
export const INKS: Ink[] = ['king', 'cat', 'mango', 'elephant']
export const NAME: Record<Figure, string> = { king: 'the king', cat: 'the cat', elephant: 'the elephant' }
