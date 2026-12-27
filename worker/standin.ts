import { isAbout } from '../shared/about.ts'
import { HOME, HOME_FOUR } from '../shared/lines.ts'
import { mumble, readMumble } from '../shared/mumble.ts'
import type { Face } from '../shared/types.ts'
import { toWords } from '../shared/words.ts'
import { toBase64 } from './bytes.ts'
import type { Transport } from './sarvam.ts'

/** Answers in place of Sarvam while there is no key, and in browser tests. Turned on only by STANDIN=1. */
const FEELINGS: [string, Face][] = [['<angry>', 'angry'], ['<sad>', 'sad'], ['<whisper>', 'whisper'], ['<happy>', 'laugh']]

/** The lines it can carry between Hindi and Tamil. Any other line comes back as it was, so the page keeps her own words and says so. */
const PAIRS: [hi: string, ta: string][] = [
  ...[...HOME, HOME_FOUR].map((l): [string, string] => [l.line, l.tamil]),
  ['राजा आ गया', 'ராஜா வந்துட்டாரு'],
  ['मिठी ने आज राजा की एक कहानी बनाई।', 'மித்தி இன்னைக்கு ஒரு ராஜா கதை வரைஞ்சிருக்கா.'],
  ['आम यहाँ है', 'மாம்பழம் இங்கே இருக்கு'],
  ['सब लोग बाहर हैं', 'எல்லாரும் வெளியே இருக்காங்க'],
  ['मैं क्या खाऊँगा', 'நான் என்ன சாப்பிடுவேன்'],
  ['राजा का आम टोपी में है', 'ராஜாவோட மாம்பழம் தொப்பியில இருக்கு'],
  ['राजा बोला, मेरा आम किसने लिया, जल्दी बताओ', 'ராஜா சொன்னாரு, என் மாம்பழத்தை யாரு எடுத்தாங்க, சீக்கிரம் சொல்லுங்க'],
]
const bare = (line: string) => line.replace(/[।.?!\s]+$/u, '').trim()
function carried(line: string, to: string): string {
  const pair = PAIRS.find((p) => p.some((l) => bare(l) === bare(line)))
  return (to === 'ta-IN' ? pair?.[1] : to === 'hi-IN' ? pair?.[0] : undefined) ?? line
}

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
    case '/v2/dictate':
      return ok({ text: 'मिठी ने आज राजा की कहानी बनाई है।', language_code: 'hi-IN', output: { text: 'மித்தி இன்னைக்கு ஒரு ராஜா கதை வரைஞ்சிருக்கா.', degraded: null } })
    case '/translate':
      return ok({ translated_text: carried(String(call.json!.input), String(call.json!.target_language_code)) })
    case '/transliterate':
      return ok({ transliterated_text: 'राजा आ गया' })
    case '/v2/chat/completions': {
      const [rules, about] = call.json!.messages as { content: string }[]
      const { line } = JSON.parse(about!.content) as { line?: string }
      if (line) return ok({ choices: [{ message: { content: JSON.stringify({ translation: carried(line, / into Tamil,/.test(rules!.content) ? 'ta-IN' : / into Hindi,/.test(rules!.content) ? 'hi-IN' : '') }) } }] })
      // It asks after the first thing she named, as a real question has to.
      const tamil = JSON.stringify(call.json!.messages).includes('Write in Tamil')
      const newest = (JSON.parse(about!.content) as { story?: { says: string }[] }).story?.at(-1)?.says ?? ''
      const named = toWords(newest).find((w) => isAbout(`${w}?`, newest, tamil ? 'ta-IN' : 'hi-IN')) ?? 'राजा'
      const question = tamil ? `${named} பிறகு எங்கே போகும்?` : `फिर ${named} का क्या हुआ?`
      return ok({ choices: [{ message: { content: JSON.stringify({ questions: [question] }) } }] })
    }
    case '/v2/systemone':
      return ok({
        answers: Object.fromEntries(Object.keys(call.json!.questions as object).map((id) => [id, { type: 'noul', noul: id === 'same' || id === 'sense' ? 0.95 : 0.05 }])),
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
