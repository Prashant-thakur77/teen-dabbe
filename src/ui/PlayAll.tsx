import { useText } from '../text/index.tsx'
import type { useShow } from '../useShow.ts'
import { Icon } from './icons.tsx'

export function PlayAll({ show: { now, show, stop } }: { show: ReturnType<typeof useShow> }) {
  const t = useText()
  return now === null ? (
    <button type="button" className="button" onClick={() => void show()}><Icon name="play" /> {t.playAll}</button>
  ) : (
    <button type="button" className="button" onClick={stop}><Icon name="stop" /> {t.stop}</button>
  )
}
