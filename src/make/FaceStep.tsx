import { useEffect, useState } from 'react'
import { webLang } from '../../shared/languages.ts'
import type { Face, Lang } from '../../shared/types.ts'
import { useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { FacePicker } from '../ui/faces.tsx'
import type { Box } from './draft.ts'

export function FaceStep({ box, lang, onPick, onBack }: { box: Box; lang: Lang; onPick(f: Face): void; onBack(): void }) {
  const t = useText()
  /** A small child taps twice. The second tap of "These words" lands here, and the face is the one choice that has to be hers. Keys are not held back. */
  const [asleep, setAsleep] = useState(true)
  useEffect(() => {
    const wake = setTimeout(() => setAsleep(false), 600)
    return () => clearTimeout(wake)
  }, [])
  return (
    <>
      <Ask of="whichFace" />
      <blockquote className="line"><p lang={webLang(lang)}>{box.line}</p></blockquote>
      <div style={{ display: 'contents', pointerEvents: asleep ? 'none' : undefined }}><FacePicker label={t.whichFace} family={lang} chosen={box.face} onPick={onPick} /></div>
      <button type="button" className="quiet" onClick={onBack}>{t.fix}</button>
    </>
  )
}
