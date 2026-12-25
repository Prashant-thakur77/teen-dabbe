import type { Face } from '../../shared/types.ts'
import { FacePicker } from '../ui/faces.tsx'
import type { Box } from './draft.ts'

export function FaceStep({ box, onPick, onBack }: { box: Box; onPick(f: Face): void; onBack(): void }) {
  return (
    <>
      <h1 id="step">Which face?</h1>
      <blockquote className="line"><p>{box.line}</p></blockquote>
      <FacePicker label="Which face?" chosen={box.face} onPick={onPick} />
      <button type="button" className="quiet" onClick={onBack}>Change the words</button>
    </>
  )
}
