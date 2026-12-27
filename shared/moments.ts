/** What sets off which calls to Sarvam, in order. A test counts the real calls and compares them with this list. */
export type Moment = { id: string; when: string; calls: { to: string; does: string }[]; or: string }

export const MOMENTS: Moment[] = [
  { id: 'hear', when: 'She says her line', calls: [
    { to: 'saaras', does: 'writes it down, knowing the language' },
    { to: 'saaras', does: 'writes it down again, knowing nothing' },
  ], or: 'If two words differ, a grown-up is asked. Both calls start together.' },
  { id: 'letters', when: 'Somebody types "mera aam"', calls: [
    { to: 'letters', does: 'writes it as मेरा आम' },
  ], or: 'The new letters are shown first. Nothing is performed that nobody has seen.' },
  { id: 'perform', when: 'The king performs', calls: [
    { to: 'prism', does: 'says how likely the line is unfit for a child' },
    { to: 'prism', does: 'says if a child tells here that somebody hurts her' },
    { to: 'latest', does: 'says it with the face she picked' },
    { to: 'saaras', does: 'writes down what was really said, with the time of each word' },
  ], or: 'A line that is stopped never reaches the voice. If a word is off, the last two run once more. If the latest voice is out of reach, Bulbul v4 Flash steps in and the page says so.' },
  { id: 'carry', when: 'It crosses into Tamil', calls: [
    { to: 'prism', does: 'checks the line for a child, as before' },
    { to: 'prism', does: 'and asks again if she tells of being hurt' },
    { to: 'llm', does: 'carries it over, by our rules for a child\'s line' },
    { to: 'mayura', does: 'carries it over as well, in everyday speech' },
    { to: 'translate', does: 'and so does the third, all at the same time' },
    { to: 'prism', does: 'is asked about the first: is a thing, a person or an action another one now?' },
    { to: 'prism', does: 'is asked the same about the second' },
    { to: 'prism', does: 'and about the third' },
    { to: 'latest', does: 'says the Tamil line with her face' },
    { to: 'saaras', does: 'listens to that too' },
  ], or: 'Plain code keeps the one in least doubt. If all are in doubt, he hears her Hindi, with a label.' },
  { id: 'ask', when: 'She is stuck', calls: [
    { to: 'llm', does: 'thinks of one question about her own story' },
    { to: 'prism', does: 'checks that it tells her nothing, needs more than yes or no, and suits a child' },
    { to: 'flash', does: 'reads it out' },
    { to: 'saaras', does: 'makes sure every word is there' },
  ], or: 'Two questions turned down? Then the page asks its own: "And then what happened?"' },
  { id: 'paper', when: 'She drew on paper', calls: [
    { to: 'docs', does: 'reads the strips a grown-up wrote on' },
  ], or: 'The drawings never leave the browser. If nothing can be read, somebody types the lines.' },
]
