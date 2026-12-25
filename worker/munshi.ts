import { cleanLine } from '../shared/line.ts'
import { writtenName } from '../shared/sheet.ts'
import type { Lang, Trace } from '../shared/types.ts'
import { Say } from './errors.ts'
import { readHandwriting, SarvamError, type Page, type Transport } from './sarvam.ts'

/** Munshi, who reads letters aloud for the street. He reads what a grown-up wrote on the paper sheet. */
export async function munshiReads(t: Transport, files: Page[], lang: Lang): Promise<{ lines: string[]; trace: Trace[] }> {
  const start = Date.now()
  let read: Record<string, string>
  try {
    read = await readHandwriting(t, files, lang)
  } catch (e) {
    if (!(e instanceof SarvamError)) throw e
    if ([401, 402, 403].includes(e.status)) throw new Say('voice_off', 'Munshi is away today. Type the lines. Your drawings stay.')
    throw new Say('voice_busy', 'Munshi could not read it this time. Type the lines, or try again.', true)
  }
  const lines = [0, 1, 2].map((i) => cleanLine(read[writtenName(i)] ?? '', lang).line)
  const found = lines.filter(Boolean).length
  return {
    lines,
    trace: [{ who: 'Munshi', product: 'Document AI', did: 'read the handwriting', ms: Date.now() - start, result: `${found} of ${files.length} lines read` }],
  }
}
