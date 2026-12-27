import { useEffect, useRef, useState } from 'react'
import { actorsIn, oneOfEach } from '../../shared/figures.ts'
import { FACES, type Face, type HiddenBox } from '../../shared/types.ts'
import { useText } from '../text/index.tsx'
import { Alert } from '../ui/Alert.tsx'
import { giveFile } from '../ui/giveFile.ts'
import { Icon } from '../ui/icons.tsx'
import './stickers.css'

/** Fetched when the finished comic is on the page, so it also works on a train. */
const load = () => import('./sticker.ts')

/** As many of them as get stickers. A long row of the same four faces is no fun. */
const MOST = 3

type One = { face: Face; file: File; url: string }

/** Those from the story, cut out in all four feelings. They are made on this device, one after another. */
export function Stickers({ boxes }: { boxes: HiddenBox[] }) {
  const t = useText()
  const [made, setMade] = useState<One[]>([])
  const [state, setState] = useState<'' | 'busy' | 'done' | 'failed'>('')
  const gone = useRef(false)
  const urls = useRef<string[]>([])
  useEffect(() => {
    gone.current = false
    return () => { gone.current = true; urls.current.forEach((u) => URL.revokeObjectURL(u)) }
  }, [])
  const cast = oneOfEach(actorsIn(boxes)).slice(0, MOST)
  useEffect(() => void load().then((m) => m.warm(cast)).catch(() => {}), [boxes.length])
  if (!cast.length) return null

  const make = async () => {
    setState('busy')
    setMade([])
    try {
      const { sticker } = await load()
      for (const [i, who] of cast.entries()) for (const face of FACES) {
        const file = await sticker(who, face, `teen-dabbe-${i + 1}-${face}.png`)
        if (gone.current) return
        const url = URL.createObjectURL(file)
        urls.current.push(url)
        setMade((m) => [...m, { face, file, url }])
      }
      setState('done')
    } catch {
      if (!gone.current) setState('failed')
    }
  }

  return (
    <div className="stickers" data-keep>
      {state === '' || state === 'failed' ? <button type="button" className="quiet" onClick={() => void make()}><Icon name="sticker" /> {t.stickers}</button> : <p className="big" role="status">{t.stickerTap}</p>}
      {made.length > 0 && (
        <ul>
          {made.map((s) => (
            <li key={s.file.name}>
              <button type="button" aria-label={`${t.stickers}: ${t.faces[s.face]}`} onClick={() => void giveFile(s.file)}><img src={s.url} alt="" width="512" height="512" /></button>
            </li>
          ))}
        </ul>
      )}
      {state === 'failed' && <Alert>{t.broke}</Alert>}
    </div>
  )
}
