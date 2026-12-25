import { VOICES, type VoiceId } from '../../shared/types.ts'
import { clip, hasClip } from '../clips.ts'
import type { Loaded } from '../sound.ts'
import { useText } from '../text/index.tsx'
import { Icon } from '../ui/icons.tsx'
import type { Box } from './draft.ts'

export const CAST_NAMES: Record<VoiceId, string> = { raja: 'Raja', billi: 'Billi', dost: 'Dost', daadi: 'Daadi' }

type Props = { box: Box; onVoice(v: VoiceId): void; play(s: Promise<Loaded>): Promise<boolean>; onBack(): void; onSilent(): void; onDone(): void }

export function TouchStep({ box, onVoice, play, onBack, onSilent, onDone }: Props) {
  const t = useText()
  if (!box.mouth) {
    return (
      <>
        <h1 id="step">{t.who}</h1>
        <p className="big">{t.comeAlive}</p>
        <div className="row">
          <button type="button" className="quiet" onClick={onSilent}>{t.nobody}</button>
          <button type="button" className="quiet" onClick={onBack}>{t.drawMore}</button>
        </div>
      </>
    )
  }
  return (
    <>
      <h1 id="step">{t.voice}</h1>
      <div className="voices" role="group" aria-label={t.voice}>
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
            <span>{t.voices[v]}</span>
          </button>
        ))}
      </div>
      <button type="button" className="button" onClick={onDone}>{t.thisOne} <Icon name="next" /></button>
      <p className="hint">{t.wrongOne}</p>
    </>
  )
}
