import list from './home-clips.json' with { type: 'json' }
import type { Beat } from './types.ts'

/** The stored clips of the sample story: a file for each name, and when each word in it is spoken. */
export const HOME_CLIPS = list as unknown as { standin: boolean; files: Record<string, string>; beats?: Record<string, Beat[]> }
