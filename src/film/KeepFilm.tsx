import { useEffect, useRef, useState } from 'react'
import type { Names } from '../../shared/names.ts'
import { fill, useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { Icon } from '../ui/icons.tsx'
import type { Scene } from './film.ts'

/** The film maker is fetched when a finished comic is on the page, not before. */
const load = () => import('./film.ts')

type Props = { scenes(): Promise<Scene[]>; names?: Names | undefined }

/** Makes the comic into a video file on this device. Where a browser cannot, there is no button. */
export function KeepFilm({ scenes, names }: Props) {
  const t = useText()
  const [can, setCan] = useState(false)
  const [part, setPart] = useState<number | null>(null)
  const [film, setFilm] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const work = useRef<AbortController | null>(null)
  const said = `${names?.from ?? ''}|${names?.to ?? ''}`

  useEffect(() => {
    let gone = false
    void load().then((m) => m.filmTools()).then((tools) => !gone && setCan(!!tools), () => {})
    return () => {
      gone = true
      work.current?.abort()
    }
  }, [])
  useEffect(() => () => void (film && URL.revokeObjectURL(film.url)), [film])
  // The names stand in the film. Other names, another film.
  useEffect(() => () => {
    work.current?.abort()
    setFilm(null)
    setPart(null)
  }, [said])

  const make = async () => {
    const mine = (work.current = new AbortController())
    setFailed(false)
    setPart(0)
    try {
      const { makeFilm } = await load()
      const file = await makeFilm(await scenes(), {
        names, signal: mine.signal, onPart: setPart,
        words: { aiVoice: t.aiVoice, own: t.ownVoice, picked: t.picked, heard: t.heardAs },
      })
      if (!mine.signal.aborted) setFilm({ file, url: URL.createObjectURL(file) })
    } catch {
      if (!mine.signal.aborted) setFailed(true)
    } finally {
      if (!mine.signal.aborted) setPart(null)
    }
  }

  if (!can) return null
  const share = film && navigator.canShare?.({ files: [film.file] })
  return (
    <div className="film" data-keep>
      <p className="unseen" role="status">{part !== null ? fill(t.filmMaking, { n: 0 }) : film ? t.filmSave : ''}</p>
      {film ? (
        <>
          <video src={film.url} controls playsInline aria-label={t.keepFilm} />
          <div className="row">
            {share && <button type="button" className="button" onClick={() => void navigator.share({ files: [film.file] }).catch(() => {})}>{t.filmShare}</button>}
            <a className={share ? 'quiet' : 'button'} href={film.url} download={film.file.name}>{t.filmSave}</a>
          </div>
        </>
      ) : (
        <button type="button" className="quiet" disabled={part !== null} onClick={() => void make()}>
          <Icon name="film" /> <span className="count">{part === null ? t.keepFilm : fill(t.filmMaking, { n: Math.round(part * 100) })}</span>
        </button>
      )}
      {failed && <Alert>{t.filmFail}</Alert>}
      <p className="hint">{t.filmHere}</p>
    </div>
  )
}
