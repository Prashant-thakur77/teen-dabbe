import type { ReactNode } from 'react'
import type { VoiceId } from '../../shared/types.ts'

const eyes = <path className="dot" d="M38 56h.1M62 56h.1" />
const HEAD = 'M50 30c18 0 29 11 28 28-1 18-12 29-28 29S23 76 22 58c-1-17 10-28 28-28Z'

/** Who could be speaking, for a child who cannot read the name. */
const ART: Record<VoiceId, ReactNode> = {
  raja: (
    <>
      <path className="skin" d={HEAD} />
      <path className="gold" d="M22 38 18 10l17 13L50 5l15 18 17-13-4 28c-18-7-38-7-56 0Z" />
      {eyes}
      <path d="M50 70c-5-6-15-5-21 1 7 5 15 5 21-1Zm0 0c5-6 15-5 21 1-7 5-15 5-21-1Z" className="hair" />
    </>
  ),
  billi: (
    <>
      <path className="grey" d="M24 47 20 14l21 17c6-1 12-1 18 0l21-17-4 33c8 23-7 40-26 40S16 70 24 47Z" />
      {eyes}
      <path d="M50 66v5m0 0c-3 5-9 5-11 1m11-1c3 5 9 5 11 1M8 60l17 4M8 76l17-5M92 60l-17 4M92 76l-17-5" />
    </>
  ),
  dost: (
    <>
      <path className="skin" d={HEAD} />
      <path className="hair" d="M21 53C15 28 32 14 52 15c21 0 33 15 27 38-4-6-6-10-7-16-13 5-29 5-40-2-2 8-6 13-11 18Z" />
      {eyes}
      <path d="M37 70c7 8 19 8 26 0" />
    </>
  ),
  daadi: (
    <>
      <path className="silver" d="M50 22c-9 0-14-5-13-11 1-7 25-8 26 0 1 6-4 11-13 11Z" />
      <path className="skin" d={HEAD} />
      <path className="silver" d="M20 58c-3-25 12-37 30-37s33 12 30 37c-3-13-14-22-30-24-16 2-27 11-30 24Z" />
      <circle cx="37" cy="57" r="10" /><circle cx="63" cy="57" r="10" /><path d="M47 56c2-2 4-2 6 0" />
      <path className="dot" d="M38 57h.1M64 57h.1" />
      <path d="M40 75c6 4 14 4 20 0" />
    </>
  ),
}

export const VoiceArt = ({ voice }: { voice: VoiceId }) => <svg className="voice-art" viewBox="0 0 100 92" aria-hidden="true">{ART[voice]}</svg>
