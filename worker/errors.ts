import type { ApiError, ErrorCode } from '../shared/types.ts'

const STATUS: Record<ErrorCode, number> = {
  bad_input: 400, too_big: 413, no_speech: 422, not_for_children: 422, too_private: 422, unkind: 422, tell_someone: 422, limit_you: 429, limit_all: 429,
  voice_busy: 503, voice_off: 503, not_found: 404, gone: 410, not_yours: 403, consent_needed: 403, server: 500,
}

/** An error with a sentence the page can show as it is. */
export class Say extends Error {
  readonly code: ErrorCode
  readonly retry: boolean
  constructor(code: ErrorCode, say: string, retry = false) {
    super(say)
    this.code = code
    this.retry = retry
  }
  get status(): number {
    return STATUS[this.code]
  }
  toJSON(): ApiError {
    return { error: { code: this.code, say: this.message, retry: this.retry } }
  }
}
