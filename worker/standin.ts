import { mumble, readMumble } from '../shared/mumble.ts'
import type { Face } from '../shared/types.ts'
import { toBase64 } from './bytes.ts'
import type { Transport } from './sarvam.ts'

/** Answers in place of Sarvam while there is no key, and in browser tests. Turned on only by STANDIN=1. */
const FEELINGS: [string, Face][] = [['<angry>', 'angry'], ['<sad>', 'sad'], ['<whisper>', 'whisper'], ['<happy>', 'laugh']]

export const standin: Transport = async (call) => {
  const ok = (body: unknown) => ({ status: 200, body })
  switch (call.path) {
    case '/text-to-speech': {
      const text = String(call.json!.text)
      const face = FEELINGS.find(([tag]) => text.includes(tag))?.[1] ?? 'flat'
      const words = text.replace(/<[^>]*>|\[[^\]]*\]/g, '').trim()
      return ok({ request_id: 'standin', audios: [toBase64(mumble(words, face))] })
    }
    case '/speech-to-text': {
      const own = readMumble(call.sound!.bytes)
      return ok({ transcript: own?.text ?? 'राजा आ गया', language_code: 'hi-IN', language_probability: 0.99, ...(own ? { words: own.words } : {}) })
    }
    case '/translate':
      return ok({ translated_text: `(${String(call.json!.target_language_code)}) stand-in words`.replace(/[()]/g, '') })
    case '/transliterate':
      return ok({ transliterated_text: 'राजा आ गया' })
    case '/v2/chat/completions': {
      const question = JSON.stringify(call.json!.messages).includes('Write in Tamil') ? 'பிறகு ராஜா என்ன செய்தார்?' : 'फिर राजा ने क्या किया?'
      return ok({ choices: [{ message: { content: JSON.stringify({ question }) } }] })
    }
    case '/v2/systemone':
      return ok({
        answers: Object.fromEntries(Object.keys(call.json!.questions as object).map((id) => [id, { type: 'noul', noul: 0.05 }])),
      })
  }
  // The stand-in cannot read. It gives back three fixed lines, the first for the first box.
  if (call.path.endsWith('/parse')) return ok({ job_id: `standin_${call.pages!.files.map((f) => /\d/.exec(f.name)![0]).join('')}`, status: 'pending' })
  if (call.path.endsWith('/status')) return ok({ status: 'completed' })
  const boxes = /standin_(\d+)/.exec(call.path)?.[1] ?? ''
  return ok({
    documents: [...boxes].map((n) => ({
      filename: `line-${n}.png`,
      pages: [{ blocks: [{ text: ['राजा आ गया', 'आम यहाँ है', 'सब लोग बाहर हैं'][Number(n) - 1], layout_tag: 'paragraph', reading_order: 1 }] }],
    })),
  })
}
