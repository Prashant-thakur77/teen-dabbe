/** `times`: so many calls to it at once. `by`: the product whose helper and code make this call, when it is not its own. */
type Call = { to: string; does: string; times?: number; by?: string }
/** What sets off which calls to Sarvam, in order. A test counts the real calls and compares them with this list. */
export type Moment = { id: string; when: string; calls: Call[]; or: string }

export const MOMENTS: Moment[] = [
  { id: 'hear', when: 'She says her line', calls: [
    { to: 'saaras', does: 'writes it down, knowing the language' },
    { to: 'saaras', does: 'writes it down again, knowing nothing' },
  ], or: 'If two words differ, a grown-up is asked. Both calls start together.' },
  { id: 'letters', when: 'Somebody types "mera aam"', calls: [
    { to: 'letters', does: 'writes it as मेरा आम' },
  ], or: 'The new letters are shown first. Nothing is performed that nobody has seen.' },
  { id: 'perform', when: 'The king performs', calls: [
    { to: 'prism', times: 2, does: 'says how likely the line is unfit for a child, and if a child tells here of harm at home' },
    { to: 'latest', does: 'says it with the face she picked' },
    { to: 'saaras', does: 'writes down what was really said, with the time of each word' },
  ], or: 'A line that is stopped never reaches the voice. If a word is off, the last two run once more. If the latest voice is out of reach, Bulbul v4 Flash steps in and the page says so.' },
  { id: 'carry', when: 'It crosses into Tamil', calls: [
    { to: 'prism', times: 2, does: 'looks at her line first, as before' },
    { to: 'llm', by: 'translate', does: 'carries it over, by our rules for a child\'s line' },
    { to: 'mayura', does: 'carries it over as well, in everyday speech' },
    { to: 'translate', does: 'and so does the third, all at the same time' },
    { to: 'prism', times: 3, does: 'compares each of the three with hers' },
    { to: 'llm', by: 'translate', does: 'carries it back into her language, for a parent who cannot read his' },
    { to: 'prism', does: 'compares that reading with his line, so that a made-up one is not shown' },
    { to: 'latest', does: 'says the Tamil line with her face' },
    { to: 'saaras', does: 'listens to that too' },
  ], or: 'Plain code turns down one that changed a relative or mostly copied her words, and keeps the one in least doubt. If a word looks copied, Prism is asked about that word too. If all are in doubt, he hears her Hindi, with a label. If the reading back is in doubt, an open model on Token Factory reads the line instead. The parent sees every line before the link goes out, and can put it right.' },
  { id: 'ask', when: 'She is stuck', calls: [
    { to: 'prism', times: 2, does: 'looks at her line, also when it is a recording' },
    { to: 'llm', does: 'thinks of one question about her own story' },
    { to: 'prism', does: 'checks that it tells her nothing, needs more than yes or no, and suits a child' },
    { to: 'prism', does: 'checks that her story has not answered it already, and that it makes sense' },
    { to: 'flash', does: 'reads it out' },
    { to: 'saaras', does: 'makes sure every word is there' },
  ], or: 'All turned down three times? Then the page asks its own: "And then what happened?"' },
  { id: 'note', when: 'A parent adds a message', calls: [
    { to: 'dictate', does: 'writes down what was meant, and once more in his language' },
    { to: 'prism', does: 'compares the two' },
    { to: 'llm', does: 'says in the language of the parent what stands there' },
    { to: 'prism', does: 'checks that too' },
  ], or: 'If they differ, the message stays as the parent said it. It can be changed before it goes out with the link, and nothing of it is kept.' },
  { id: 'paper', when: 'She drew on paper', calls: [
    { to: 'docs', does: 'reads the strips a grown-up wrote on' },
  ], or: 'The drawings never leave the browser. If nothing can be read, somebody types the lines.' },
]
