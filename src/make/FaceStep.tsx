import { webLang } from '../../shared/languages.ts'
import type { Face, Lang } from '../../shared/types.ts'
import { useText } from '../text/index.tsx'
import { FacePicker } from '../ui/faces.tsx'
import type { Box } from './draft.ts'

export function FaceStep({ box, lang, onPick, onBack }: { box: Box; lang: Lang; onPick(f: Face): void; onBack(): void }) {
  const t = useText()
  return (
    <>
      <h1 id="step">{t.whichFace}</h1>
      <blockquote className="line"><p lang={webLang(lang)}>{box.line}</p></blockquote>
      <FacePicker label={t.whichFace} chosen={box.face} onPick={onPick} />
      <button type="button" className="quiet" onClick={onBack}>{t.fix}</button>
    </>
  )
}
