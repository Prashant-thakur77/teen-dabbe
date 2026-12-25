/** Every Sarvam product in the app, with its job and the function that calls it. `npm run evidence` finds the line numbers again. */
type Row = { id: string; product: string; who: string; job: string; file: string; find: string }

export const ROWS: Row[] = [
  { id: 'saaras', product: 'Saaras v4', who: 'Kaan', job: 'Writes down her line word for word, twice, to see if both agree. Later it listens to every performance, reports each word that was lost or added, and says when each word was spoken, so the words light up with the voice.', file: 'worker/kaan.ts', find: 'export async function kaanListens' },
  { id: 'latest', product: "Sarvam's latest TTS model", who: 'Natak', job: 'Performs one line with one feeling: angry, sad, laughing or whispering.', file: 'worker/natak.ts', find: 'export async function natakPerforms' },
  { id: 'flash', product: 'Bulbul v4 Flash', who: 'Natak', job: 'Reads the same lines with no feeling, as the comparison in the listening test. Reads out each question on the page, for a child or a grandparent who cannot read. Steps in when the latest voice is out of reach.', file: 'worker/sarvam.ts', find: 'export const speakPlain' },
  { id: 'llm', product: 'Sarvam 105B', who: 'Hunkara', job: 'Listens to the boxes so far and asks one question about them, so that nobody is stuck before a bare box. It never writes any of the story. A question that tells her something is thrown away.', file: 'worker/hunkara.ts', find: 'export async function hunkaraAsks' },
  { id: 'mayura', product: 'Mayura', who: 'Dubhashi', job: 'Carries her line into his language, in everyday speech.', file: 'worker/dubhashi.ts', find: 'export async function dubhashiCarries' },
  { id: 'translate', product: 'Sarvam Translate', who: 'Dubhashi', job: 'Tries again when the guard turns the first translation down.', file: 'worker/sarvam.ts', find: 'export async function translate(' },
  { id: 'prism', product: 'Sarvam Prism', who: 'Pehredaar', job: 'Gives the probability of a yes. Does this translation add something, or lose something? Is this line unfit for a small child? Does this question tell her something she has not said?', file: 'worker/pehredaar.ts', find: 'export async function compareTranslation' },
  { id: 'letters', product: 'Transliterate', who: 'Munshi', job: 'Turns mera aam, typed in English letters, into मेरा आम.', file: 'worker/sarvam.ts', find: 'export async function transliterate' },
  { id: 'docs', product: 'Document AI', who: 'Munshi', job: 'Reads the line a grown-up wrote under each box of the paper sheet.', file: 'worker/munshi.ts', find: 'export async function munshiReads' },
]
