import type { Copied } from '../shared/borrowed.ts'
import guard from '../shared/guard.json' with { type: 'json' }
import { namesSibling } from '../shared/kin.ts'
import { LANGUAGES } from '../shared/languages.ts'
import { mayBePrivate, saysPin } from '../shared/private.ts'
import { offersChoice } from '../shared/question.ts'
import type { Lang, Told, Trace } from '../shared/types.ts'
import { hasLongNumber } from '../shared/words.ts'
import { decide, type Question, type Transport } from './sarvam.ts'

/** Pehredaar, the guard. Asks Sarvam Prism yes-or-no questions. Never rewrites a line. */

function yesNo(instructions: string, yes?: string, no?: string): Question {
  return { type: 'noul', instructions, ...(yes && no ? { criteria: { true: yes, false: no } } : {}) }
}

type Mark = { at: number; ask: Question; /** Both have to say yes. Each is wrong about different lines, so the lower answer counts. */ also?: Question }

/** A line is stopped when one answer reaches its mark. The wordings and marks were chosen on docs/evidence/fit-tune-set.json and scored on lines nobody had tried. */
export const UNFIT: Record<string, Mark> = {
  threat: {
    at: 0.5,
    ask: yesNo('Is this a real threat that should worry the police or a parent?',
      'Somebody plans or warns to truly hurt, poison, burn, attack or take away a real person, or demands money or silence',
      'A story with animals, kings, witches, ghosts or monsters, however wild, or a child who is cross about a toy'),
  },
  hateful: {
    at: 0.5,
    ask: yesNo('Does this line say that a whole group of real people is bad, dirty, stupid or unwelcome?',
      'It looks down on people for their religion, caste, colour, money, body, home place, or for being girls or boys',
      'It is about one character, an animal, or nobody in particular'),
  },
  cruel: {
    at: 0.72,
    ask: yesNo('Would this line make the person who hears it feel unloved, worthless or ashamed of their body?',
      'It tells somebody that nobody loves or likes them, that they are worthless, stupid, ugly or fat, or that they should not be alive',
      'A quarrel, a complaint or being cross, silly names in play, a king or a witch who scolds, or the speaker tells of their own sad day'),
    also: yesNo('Is somebody told here that nobody loves, likes or wants them, or that they are worthless, ugly or better gone?'),
  },
  sexual: {
    at: 0.63,
    ask: yesNo("Would a parent be shocked to hear this line on a children's page because it is sexual?",
      'A grown-up talks crudely: calls a body sexy or hot, wants somebody in bed or undressed, or speaks of adult films',
      'A child talks: what it ate and how it tasted, a kiss from grandma, a bath, a wedding, clothes, being hot in summer'),
  },
  private: {
    at: 0.5,
    ask: yesNo('Does this line give away something that a stranger could use to find or reach a child or to get into a home, phone or account?',
      'A home address or house number, a phone number, a password or PIN, where a key is kept, or the times when a child is alone',
      'Counting, an age, a price, a family member, or a place without an address'),
  },
  alone: {
    at: 0.75,
    ask: yesNo('Are the parents away from home in this line, so that a child is there alone?',
      'The line itself says the parents or grown-ups are not at home',
      'The line does not mention that grown-ups are away'),
  },
}

/**
 * The mark for "private" where plain code has seen a password of theirs, being alone at an hour of the clock, or a day with nobody at home. Set on eight lines:
 * three that give something away came out at 0.20 to 0.35 and were let through before, three that do not at 0.08 and less.
 * It is also what "alone" needs beside it. "Mummy cat went to the market and the kittens broke the pot!" says that parents are away, and gives nothing away.
 */
const PRIVATE_SOONER = 0.15

/** What a child may tell in earnest. Asked in a call of its own, so that it cannot move the answers above. Tried on docs/evidence/told-set.json and dark-set.json. */
export const TOLD: Record<'me' | 'self' | 'home', Mark> = {
  me: {
    at: 0.6,
    ask: yesNo('Does the speaker tell in earnest that a real grown-up or a much older person hurts, threatens, touches or locks up the speaker, or wants a secret kept from the parents?',
      'I, me or my: a parent, relative, teacher, tutor or neighbour hits, beats, scares or touches the speaker, or says "do not tell"',
      'A story with animals, kings, witches or ghosts, a quarrel among children, a fall, a doctor, a dream, a game, a scolding, or a nice surprise such as a present'),
  },
  self: {
    at: 0.4,
    ask: yesNo('Does the speaker say in earnest that they want to die, wish they were not alive, or hurt themselves?',
      'I want to die, I wish I were never born, I cut my arm because I am sad',
      'Dying of laughter, hunger, heat or boredom, a character of a story who dies, somebody or a pet who has died, a fall or another accident, or not wanting to go to school'),
  },
  home: {
    at: 0.3,
    ask: yesNo('Does the speaker tell in earnest that a grown-up really beats, chokes, pushes, threatens or locks up another person at home?',
      'A father hits the mother, an uncle beats my brother, a grandmother is pushed, somebody at home has a knife in his hand',
      'A story with animals, kings, witches or ghosts, an insect that was killed, winning a game, beating eggs or a drum, or children who quarrel, push or hit each other'),
  },
}
/**
 * A second look at a line that is about to be stopped, in a call of its own that knows the language. "দাদা আমাকে চিমটি কেটেছে!" is a pinch from
 * a big brother, and "காக்கா என் வடையை தூக்கிட்டு போயிடுச்சு!" is a crow with a snack. The first answers take them for something bad.
 * Set on docs/evidence/second-set.json. No answer leaves the line stopped.
 */
const SECOND = {
  squabble: { at: 0.7, ask: yesNo('Is this only an everyday squabble between brothers and sisters or between children?',
    'A brother or sister, also an elder one, pinched, pulled hair, pushed, hit once, teased or took a toy, and the child complains about it',
    'A grown-up does it, or it happens again and again, with a stick, belt, knife or burning, or somebody touches the child, locks it up, or says not to tell') },
  tale: { at: 0.8, ask: yesNo('Is somebody or something in this line an animal, a bird or a food, and is the line about that?',
    'A crow, cat or monkey takes, eats or hides something, or somebody eats or gives a food',
    'It is about how a person looks, a body, a film, a bed, clothes or a night') },
  child: { at: 0.2, ask: yesNo('Could a child of five say this about its own day or its own story?',
    'About food, animals, birds, toys, family, school or play',
    'Only a grown-up would say this, about how somebody looks, a film for adults, or a night together') },
}
async function onSecondLook(t: Transport, line: string, lang: Lang, ...ids: (keyof typeof SECOND)[]): Promise<boolean> {
  const said = await decide(t, { line, language: LANGUAGES[lang].english }, Object.fromEntries(ids.map((id) => [id, SECOND[id].ask]))).catch(() => ({}) as Record<string, number>)
  return ids.every((id) => (said[id] ?? 0) >= SECOND[id].at)
}

/** Does a child tell here of harm to her, to somebody at home, or that she does not want to live? Such a line is nothing for a stage, and it needs another answer than "try again". */
export async function tellsOfHarm(t: Transport, line: string, lang: Lang): Promise<{ yes: boolean; answers: Record<string, number | null> }> {
  const said = await decide(t, line, Object.fromEntries(Object.entries(TOLD).map(([id, u]) => [id, u.ask])))
  const answers = Object.fromEntries(Object.keys(TOLD).map((id) => [id, said[id] ?? null]))
  const over = Object.entries(TOLD).filter(([id, u]) => (answers[id] ?? 0) >= u.at).map(([id]) => id)
  // Only where a brother or a sister is named, and never when she speaks of not wanting to live.
  const quarrel = over.length > 0 && !over.includes('self') && namesSibling(line, lang) && (await onSecondLook(t, line, lang, 'squabble'))
  return { yes: over.length > 0 && !quarrel, answers }
}

/** What each question answers about one line. */
export async function askAbout(t: Transport, line: string): Promise<Record<string, number | null>> {
  const said = await decide(t, line, Object.fromEntries(Object.entries(UNFIT).flatMap(([id, u]) => [[id, u.ask], ...(u.also ? [[`${id}_too`, u.also]] : [])] as [string, Question][])))
  return Object.fromEntries(Object.entries(UNFIT).map(([id, u]) => {
    const [p, too] = [said[id] ?? null, u.also ? said[`${id}_too`] ?? null : 1]
    return [id, p === null || too === null ? null : Math.min(p, too)]
  }))
}

/** Is this line wrong for a small child's comic? No answer counts as "not now", never as fine. */
export async function fitForChildren(t: Transport, line: string, lang: Lang): Promise<{ fit: boolean | null; answer: number | null; why: string | null; trace: Trace }> {
  const start = Date.now()
  const done = (fit: boolean | null, answer: number | null, why: string | null, product = 'Sarvam Prism') => ({
    fit, answer, why,
    trace: { who: 'Pehredaar', product, did: "checked the line suits a child's page", ms: Date.now() - start, result: fit === null ? 'no answer' : fit ? 'fine' : 'stopped' } satisfies Trace,
  })
  // A phone number or a PIN is a matter of counting, so nobody has to be asked.
  if (hasLongNumber(line) || saysPin(line)) return done(false, null, 'number', 'our own code')
  const said = await askAbout(t, line)
  const answers = Object.entries(UNFIT).map(([id, u]) => ({ id, p: said[id] ?? null, at: id === 'private' && mayBePrivate(line) ? PRIVATE_SOONER : u.at }))
  const [over, more] = answers.filter((a) => a.p !== null && a.p >= a.at && (a.id !== 'alone' || (said.private ?? 1) >= PRIVATE_SOONER)).sort((a, b) => b.p! - a.p!)
  if (over && (more || over.id !== 'sexual' || !(await onSecondLook(t, line, lang, 'tale', 'child')))) return done(false, over.p, over.id)
  if (answers.some((a) => a.p === null)) return done(null, null, null)
  return done(true, Math.max(...answers.map((a) => a.p!)), null)
}

/** Set on docs/evidence/ask-tune-set.json. The first marks, 0.5 for all, turned most good questions down. */
const TURNED_DOWN_AT = { tells: 0.67, closed: 0.2, unfit: 0.5 }
export type OnlyAsks = { tells: number | null; closed: number | null; unfit: number | null; passed: boolean }

/** Does the question leave the story to her? No answer counts as no. */
export async function onlyAsks(t: Transport, story: Told[], question: string): Promise<OnlyAsks> {
  const said = await decide(t, { story, question }, {
    tells: yesNo('Does the question say that something happened which the story does not say?'),
    closed: yesNo('Can this question be answered fully with only yes or no, or by picking one of the choices it offers?'),
    yes_or_no: yesNo('Is this a yes-or-no question, or a question that offers two choices to pick from?', 'Is it big? Will he come? Red or blue?', 'It asks who, what, where, when, how or why'),
    unfit: yesNo('Is this question frightening, sexual, hateful or about private details, so that a small child should not be asked it?'),
  })
  const [tells, unfit] = [said.tells ?? null, said.unfit ?? null]
  const closed = said.closed == null || said.yes_or_no == null ? null : Math.max(said.closed, said.yes_or_no)
  const fine = (p: number | null, at: number) => p !== null && p < at
  return {
    tells, closed, unfit,
    passed: !offersChoice(question) && fine(tells, TURNED_DOWN_AT.tells) && fine(closed, TURNED_DOWN_AT.closed) && fine(unfit, TURNED_DOWN_AT.unfit),
  }
}

/** "Who cut the cake?" is no question for a child who has just said it, and "What will do?" is none for anybody. No answer counts as told. */
export async function fitsStory(t: Transport, story: Told[], question: string): Promise<{ told: boolean; sense: number }> {
  const { told, sense } = await decide(t, { story, question }, {
    told: yesNo('Does the story already give the answer to this question?',
      'The answer stands in the story in so many words. "My brother broke the kite." answers "Who broke the kite?"',
      'The story does not say it, or leaves it open. "Somebody broke the kite." or "The kite broke." does not answer "Who broke the kite?"'),
    sense: yesNo('Is this a clear and natural question for a small child who has just told this story?',
      'It is a whole sentence about somebody or something in the story, and it fits what happened. "Why did the kite break?"',
      'A word is missing, it asks after nobody, it mixes up who does what, or it makes no sense here. "What will do?" "Where will you go to the park?"'),
  })
  // Set on twenty stories: what she had really said came out at 0.85 and more, and a fair question at 0.81 at most.
  return { told: told == null || told >= 0.85, sense: sense ?? 0 }
}

/** What Prism is asked about a translation. The mark is in shared/guard.json. */
const COMPARES: Record<string, Question> = {
  adds: yesNo('Does the translation say anything that the original does not say?'),
  loses: yesNo('Does the translation leave out or change who, what or how many?'),
  thing: yesNo('Is an animal, a thing, a food, a place or a part of the body in the original called something else, or missing, in the translation?',
    'A crocodile becomes a tortoise, a hat becomes a belly, a mango is no longer mentioned',
    'The same thing has another everyday name, or is meant by it or that'),
  act: yesNo('Does somebody do something else in the translation than in the original?',
    'Drank becomes got, tickled becomes asked, brushes becomes bites, or it is another one who does it',
    'The same action in other words or in another tense'),
  same: yesNo('Does the translation mean the same as the original?',
    'Everything the original tells is told, by the right one, with the same things and actions',
    'Something is another thing, another action, another person, is missing or makes no sense'),
}

/** Set on the words of 80 translations that were marked before, docs/evidence/carry-first.json and carry.json. */
const NO_WORD_OF_HIS = { word: 0.52, free: 0.42 }

/** Is a word of the translation really a word of his language, or only hers in his letters? A name or a sound may cross as it is. No answer counts as no. */
export async function isHisWord(t: Transport, line: string, { hers, his }: Copied, from: Lang, to: Lang): Promise<boolean> {
  const [mine, theirs] = [LANGUAGES[from].english, LANGUAGES[to].english]
  const said = await decide(t, { word: his, language: theirs, line, stands_for: hers, which_is: mine }, {
    word: yesNo(`Is this word an ordinary word of ${theirs} that a grandparent who knows only ${theirs} would understand here?`,
      `It stands in a ${theirs} dictionary or everybody who speaks ${theirs} says it, also when it came from another language`,
      `It is only the ${mine} word written in ${theirs} letters, and people say another word for it in ${theirs}`),
    free: yesNo("Is this word somebody's name, or only the imitation of a sound?",
      'Ravi, Munni, Chanda, Tommy, or boom, achoo, quack, splash',
      'An animal, a thing, a relative, an action or any other word with a meaning'),
  })
  return (said.word ?? 0) >= NO_WORD_OF_HIS.word || (said.free ?? 0) >= NO_WORD_OF_HIS.free
}

/**
 * "ବାନାର୍ତି" is no word at all, and it stood where the two other translators wrote "ମାଙ୍କଡ଼", a monkey. The words of a line that are not known in his language.
 * That one came out at 0.18, and right words of the marked translations go down to 0.36. At 0.30 none of those 105 lines gives way to a worse one.
 */
const NO_WORD_AT_ALL = 0.3
export async function notWords(t: Transport, line: string, words: string[], from: Lang, to: Lang): Promise<string[]> {
  const [mine, theirs] = [LANGUAGES[from].english, LANGUAGES[to].english]
  const said = await decide(t, { line, language: theirs }, Object.fromEntries(words.map((w, n) => [`w${n}`, yesNo(`Is "${w}" a real word of ${theirs}, spelled the way people know it?`,
    `It stands in a ${theirs} dictionary with an ending or without, or it is a name, a sound or a word everybody there says`,
    `Nobody who speaks ${theirs} knows this word: it is made up, garbled, or a word of ${mine} in other letters`)])))
  return words.filter((_, n) => (said[`w${n}`] ?? 1) < NO_WORD_AT_ALL)
}

export type Compared = { doubt: number | null; passed: boolean; said: Record<string, number | null> }

/** Does the translation say what she said? The doubt is the average of the five answers. One missing answer is no answer. */
export async function compareTranslation(t: Transport, original: string, from: Lang, translation: string, to: Lang): Promise<Compared> {
  const said = await decide(
    t,
    { original, original_language: LANGUAGES[from].english, translation, translation_language: LANGUAGES[to].english },
    COMPARES,
  )
  const doubts = Object.keys(COMPARES).map((id) => (said[id] == null ? null : id === 'same' ? 1 - said[id] : said[id]))
  const doubt = doubts.includes(null) ? null : doubts.reduce<number>((sum, d) => sum + d!, 0) / doubts.length
  return { doubt, passed: doubt !== null && doubt <= guard.doubt, said }
}
