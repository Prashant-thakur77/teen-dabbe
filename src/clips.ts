import list from '../shared/home-clips.json' with { type: 'json' }
import { loadFile, type Loaded } from './sound.ts'

/** Stored clips of the sample story, by name. They play without the internet once loaded. */
const FILES = list.files as Record<string, string>

export const hasClip = (id: string): boolean => id in FILES
export const clip = (id: string): Promise<Loaded> => (FILES[id] ? loadFile(FILES[id]) : Promise.reject(new Error(`no clip ${id}`)))
export const areStandins = list.standin
