import { VOICES, type VoiceId } from '../../shared/types.ts'
import { clip, hasClip } from '../clips.ts'
import type { Loaded } from '../sound.ts'
import { en, type Text } from '../text/en.ts'
import { useText } from '../text/index.tsx'
import { Ask } from '../ui/Ask.tsx'
import { Icon } from '../ui/icons.tsx'
import { VoiceArt } from '../ui/VoiceArt.tsx'
import type { Box } from './draft.ts'

const CAST_NAMES: Record<VoiceId, string> = { raja: 'Raja', billi: 'Billi', dost: 'Dost', daadi: 'Daadi' }
/** On other pages a voice is called by what it sounds like, in the letters of that page. */
export const nameOf = (v: VoiceId, t: Text): string => (t === en ? CAST_NAMES[v] : t.voices[v])

type Props = { box: Box; onVoice(v: VoiceId): void; play(s: Promise<Loaded>): Promise<boolean>; onBack(): void; onSilent(): void; onDone(): void }

export function TouchStep({ box, onVoice, play, onBack, onSilent, onDone }: Props) {
  const t = useText()
  if (!box.mouth) {
    return (
      <>
        <Ask key="who" of="who" />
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
      <Ask key="voice" of="voice" />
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
            <VoiceArt voice={v} />
            <b>{nameOf(v, t)}</b>
            {t === en && <span>{t.voices[v]}</span>}
          </button>
        ))}
      </div>
      <button type="button" className="button go" onClick={onDone}>{t.thisOne} <Icon name="next" /></button>
      <p className="hint">{t.wrongOne}</p>
    </>
  )
}
