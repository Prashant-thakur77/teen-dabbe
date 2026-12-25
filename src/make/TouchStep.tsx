import { CAST } from '../../shared/cast.ts'
import { VOICES, type VoiceId } from '../../shared/types.ts'
import { clip, hasClip } from '../clips.ts'
import type { Loaded } from '../sound.ts'
import { Icon } from '../ui/icons.tsx'
import type { Box } from './draft.ts'

export const CAST_NAMES: Record<VoiceId, string> = { raja: 'Raja', billi: 'Billi', dost: 'Dost', daadi: 'Daadi' }

type Props = { box: Box; onVoice(v: VoiceId): void; play(s: Promise<Loaded>): Promise<boolean>; onBack(): void; onSilent(): void; onDone(): void }

export function TouchStep({ box, onVoice, play, onBack, onSilent, onDone }: Props) {
  if (!box.mouth) {
    return (
      <>
        <h1 id="step">Who is talking? Touch them.</h1>
        <p className="big">The one you touch will come alive.</p>
        <div className="row">
          <button type="button" className="quiet" onClick={onSilent}>Nobody talks here</button>
          <button type="button" className="quiet" onClick={onBack}>Draw more</button>
        </div>
      </>
    )
  }
  return (
    <>
      <h1 id="step">What voice?</h1>
      <div className="voices" role="group" aria-label="Voice">
        {VOICES.map((v) => (
          <button
            key={v}
            type="button"
            className="voice"
            aria-pressed={box.voice === v}
            onClick={() => {
              onVoice(v)
              if (hasClip(`v-${v}`)) play(clip(`v-${v}`)).catch(() => {})
            }}
          >
            <b>{CAST_NAMES[v]}</b>
            <span>{CAST[v].label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="button" onClick={onDone}>This one <Icon name="next" /></button>
      <p className="hint">Touched the wrong one? Touch the drawing again.</p>
    </>
  )
}
