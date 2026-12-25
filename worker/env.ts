import type { ComicRoom } from './comic-room.ts'
import type { Gate } from './gate.ts'
import type { Ledger } from './ledger.ts'

export type Env = {
  SARVAM_API_KEY?: string
  /** Model id of Sarvam's latest TTS model. Private during early access, so never written in code. */
  EXPRESSIVE_TTS_MODEL?: string
  ROUND_SECRET?: string
  FAMILY_CODE?: string
  PANEL_KEY?: string
  JUDGE_CODE?: string
  REPLAY?: string
  STANDIN?: string
  ASSETS?: { fetch(input: Request | string): Promise<Response> }
  COMICS: DurableObjectNamespace<ComicRoom>
  LEDGER: DurableObjectNamespace<Ledger>
  GATE: DurableObjectNamespace<Gate>
}
