import { HOME_CLIPS } from '../shared/home-clips.ts'
import type { Beat } from '../shared/types.ts'
import { loadFile, type Loaded } from './sound.ts'

/** Stored clips of the sample story, by name. They play without the internet once loaded. */
const { files, beats } = HOME_CLIPS

export const hasClip = (id: string): boolean => id in files
export const clip = (id: string): Promise<Loaded> => (files[id] ? loadFile(files[id]) : Promise.reject(new Error(`no clip ${id}`)))
export const beatsIn = (id: string): Beat[] | undefined => beats?.[id]
export const areStandins = HOME_CLIPS.standin
