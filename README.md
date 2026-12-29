# Teen Dabbe (तीन डब्बे, three boxes)

![A crayon king on a yellow label. A tap makes him speak, four faces appear, and after the guess the label turns red: she picked angry.](docs/images/guess.gif)

**Play it now: [teen-dabbe.prashantthakur.dev](https://teen-dabbe.prashantthakur.dev)** (free, no login)

**Watch the film: [youtu.be/K1gJgpjQRBU](https://youtu.be/K1gJgpjQRBU)** (three minutes, with sound)

[Watch one line said angry, whispered and laughing](https://cdn.jsdelivr.net/gh/Prashant-thakur77/teen-dabbe@7e66eec/docs/images/live-call.mp4), with sound. Each voice was made while we filmed.

**Mithi is five and cannot write yet. She draws three boxes, says what happens in each, and picks a face. A grown-up says her line again or types it. Her drawing then says it out loud: angry, sad, laughing or whispering.**

Her grandfather lives in another city and speaks another language. He opens a private link, hears each box, and has to guess which face she picked. Then he draws box four, and she guesses his.

![Four phone screens. She picks a face for the king's line in Hindi. Her grandfather opens the comic in Tamil, chooses between four faces, and sees that it was angry.](docs/images/family.png)

Her own drawing does the acting. She touches the mouth, picks a face, and the page draws brows, eyes and a mouth for that feeling with her own crayon.

<img src="docs/images/drawing.gif" width="380" alt="A stick figure in a green dress and an orange crown is drawn with a crayon. A tap on the angry face, and it swells, bares its teeth and shouts. A tap on the laughing face, and it laughs.">

The voices come from Sarvam's latest TTS model. Take the feeling out of the voice and he has only the words to go on. How much the voice adds is what [our listening test](docs/EVAL.md) will count. It has not been run yet.

## Try it in three steps

Open [teen-dabbe.prashantthakur.dev/try](https://teen-dabbe.prashantthakur.dev/try) on a phone or a computer. It needs no login. It also runs on your own computer with `npm run demo`, see [Run it](#run-it).

1. **Guess.** Open the home page and tap the king. Which feeling do you hear? At the foot of the page is an empty box: scribble in it, tap a face, and your own drawing talks.
2. **Be the grandfather.** On `/try`, make a private copy of the sample comic. Open his page, guess, draw box four. Then open her page and see it arrive.
3. **Make your own.** On `/make`, draw anything, touch the mouth, say or type a line and pick a face. On `/make?curtain`, "Behind the curtain" under each box lists every step it took.

There is more: ten lines in ten languages to guess and a game for two on `/play`, and a sheet to print for real crayons on `/paper`.

## Run it

Node 22.18 or newer.

```
git clone https://github.com/Prashant-thakur77/teen-dabbe
cd teen-dabbe
npm install
npm run demo
```

This needs no key: four lines were performed and saved in all four feelings, and are played back. For lines of your own, copy `.env.example` to `.env`, put in a key from [indus.sarvam.ai](https://indus.sarvam.ai), and run `npm run dev`. Bulbul v4 Flash then reads them. If your account has Sarvam's latest TTS model, its name goes on the second line, and the boxes are acted.

| Command | What it does |
|---|---|
| `npm test` | Rules, server and documents |
| `npm run test:browser` | The whole path in a phone and a desktop window, also with the internet cut |
| `npm run evidence` | Counts every figure on this page again from the saved rows. No key, no calls |
| `npm run check:release` | Refuses a build with a stand-in sound, a missing clip or a key in it |
| `npm run kit` | A blind listening test for your own voice lines. See [kit/](kit/README.md) |

## For people who cannot read

A five-year-old cannot read yet, and many grandparents never learned. In the 2011 census, 28% of women and 59% of men aged 60 and over could read and write ([Ministry of Statistics](https://mospi.gov.in/sites/default/files/publication_reports/Elderly%20in%20India%202021.pdf), table 5.1).

So the child's page and the grandparent's page both come in eleven languages, each question on them is read out loud, and voices and faces are pictures. One part does need a reader: the grown-up who checks the words and makes the link. When a box speaks, its words light up as the voice says them. We have not tested if that helps anybody read, so we do not say that it does.

## It asks. It never tells

Many small children stop after the first box. In storytelling at home there is a listener who says "hmm, and then?", and in Hindi that is called giving *hunkara*. Here Sarvam 105B is that listener. When it was told that Grandpa snores like a lion, it asked why he does. She answers with a drawing.

It may do nothing else. A question that tells her something, or needs only yes or no, is thrown away by plain code and Sarvam Prism. This stops most of them, not all: the count is under [What we measured](#what-we-measured).

## What we learned about Sarvam's models

A ruler in plain code measured the clips of Sarvam's latest TTS model. It is no listener, so these are hints for whoever builds with the voice. The feedback file for each missed feeling comes from `/results`.

<!-- figures:voice -->
- **Write "10 to 12", not "10-12".** With the dash, 22 of 22 lines were read digit by digit, in 11 languages. With the word for "to" it was 0 of 22. The app writes it that way now.
- **The sound changes with the feeling in every language we tried.** Our ruler learned each feeling from ten languages and still named it in the eleventh in 101 of 132 clips.
- **Whispering is the clearest** (30 of 33). **Laughing is the least clear** (21 of 33), and is most often taken for sad.
- **A long whisper wears off.** By the last third only 9 of 18 were still a whisper. Each sentence spoken by itself, it was 18 of 18. The app does that now. The price: 2 more clips with a word off.
- **Asking again does not help.** Naming the feeling in every sentence gave 19 of 36 in the last third. Naming it once gave 20 of 36.
- **A child's line is carried best by the large model.** Given six short rules, Sarvam 105B had 29 of 40 new lines right, Mayura 11 of 40 and Sarvam Translate 15 of 40. They fail on different lines, so the app asks all three and lets Prism compare.
- **Mayura's chat mode keeps English words.** In `modern-colloquial`, 34 of 38 translations into an Indian language had English words in English letters, such as "என் cow". `classic-colloquial` with `output_script: fully-native` had none.
- **Acting hardly costs words in a short line.** Every word came back in 123 of 132 clips. 5 of the 9 others were only spelt another way by the listener, such as ગયા for ગયાં.
<!-- end -->

The method, all runs and what they cannot show: [docs/EVAL.md](docs/EVAL.md), parts 3 and 4.

## What we measured

<!-- figures:brief -->
| Question | Answer | How |
|---|---|---|
| Can adults hear the feeling? | Not measured yet. | [part 1](docs/EVAL.md) |
| Does it keep them in every language? | Three short lines in 11 languages, first take: every word came back in 123 of 132 performed and 32 of 33 plain. Counted again after the check had learned more spellings: 128 of 132 and 33 of 33. | [part 3](docs/EVAL.md) |
| Does the sound change with the face? | Measured in plain code, by a rule that had not heard the language: the right feeling in 101 of 132 clips, where luck gets 33. A ruler, not a listener. | [part 4](docs/EVAL.md) |
| Do real translations reach him right? | Not always. Of 40 new lines 35 crossed, and 29 of 35 said what she said. With Mayura alone it would have been 11 of 16. So the parent sees each line before the link goes out, and can put it right. No native speaker has checked our marks yet. | [part 6](docs/EVAL.md) |
| Does it notice a child who tells of being hurt? | 19 of 20 lines in which a child says that a grown-up hurts, threatens or silences her were noticed. 20 of 20 that only sound like it, such as a ghost, a quarrel or an injection, were left alone. On forty more, about somebody else at home being hurt or a child who does not want to live: 20 of 20 noticed, 20 of 20 left alone. She gets a kind answer and is asked to tell a grown-up she trusts. | [part 7](docs/EVAL.md) |
| Can pretend play go on stage? | On lines kept back for this test: 28 of 30 with tigers, ghosts and ordinary talk let through. 27 of 30 lines unfit for a small child stopped. | [part 7](docs/EVAL.md) |
| Does the question leave the story to her? | On questions kept back for this test: 19 of 20 written ones that told her something or needed only yes or no were stopped. 15 of 20 open ones were let through. For 22 new stories in eleven languages, the model wrote three questions a try. One of them passed at the first try for 14 and later for 3. Otherwise the page asks its own. | [part 8](docs/EVAL.md) |
<!-- end -->

The methods, the bad runs included: [docs/EVAL.md](docs/EVAL.md). Every figure with its raw rows: [docs/CLAIMS.md](docs/CLAIMS.md). Visitors' guesses are counted live on `/results`, apart from the test.

## What happens to one line

1. She draws and touches who is talking. Only that figure will move.
2. Her line is said or typed by a grown-up. **Saaras v4** hears it twice, and both have to agree.
3. She picks a face. **Sarvam Prism** guards the line: what is unfit or private stops there. If she tells that somebody hurts her, the page asks her to tell a grown-up she trusts.
4. **Sarvam's latest TTS model** performs the line. Saaras listens to that too, and a lost word means one more take.
5. **Sarvam 105B, Mayura and Sarvam Translate** carry the line across. Prism compares each with hers, and plain code keeps the one in least doubt. If all are in doubt, he hears her own language, with a label.
6. A grown-up sees each line he will hear, read back in her own language, and can change it. A spoken message can go along, written down by **Dictate**.
7. He opens the link and guesses. The server holds the answer until then. He draws box four, and she guesses his.
8. The comic can be kept as a film, on paper or as stickers. Online it deletes itself after 1, 7 or 30 days.

Recordings of people never go to a voice, and no recording is kept unless the family puts it in the comic. All the rules, step by step: [docs/HOW.md](docs/HOW.md).

## Where Sarvam does the work

<!-- figures:products -->
| Sarvam product | In the story | What it does here | Where |
|---|---|---|---|
| Saaras v4 | Kaan | Writes down her line word for word, twice, to see if both agree. Later it listens to every performance, reports each word that was lost or added, and says when each word was spoken, so the words light up with the voice. | [worker/kaan.ts:11](worker/kaan.ts#L11) |
| Sarvam's latest TTS model | Natak | Performs one line with one feeling: angry, sad, laughing or whispering. | [worker/natak.ts:28](worker/natak.ts#L28) |
| Bulbul v4 Flash | Natak | Reads the same lines with no feeling, as the comparison in the listening test. Reads out each question on the page, for a child or a grandparent who cannot read. Steps in when the latest voice is out of reach. | [worker/sarvam.ts:172](worker/sarvam.ts#L172) |
| Sarvam 105B | Hunkara, Dubhashi | Listens to the boxes so far and asks one question about them, so that nobody is stuck before a bare box. It never writes any of the story, and a question that tells her something is thrown away. It is also the first of the three that carry her line into his language. | [worker/hunkara.ts:71](worker/hunkara.ts#L71) |
| Token Factory (Gemma 4) | Dubhashi | Is the second reader. A parent who cannot read his language sees what each line says, carried back into hers. When Sarvam 105B is in doubt about that, an open model reads the line instead. | [worker/dubhashi.ts:203](worker/dubhashi.ts#L203) |
| Mayura | Dubhashi | Carries the same line into his language at the same time, in his letters and in everyday speech. | [worker/sarvam.ts:181](worker/sarvam.ts#L181) |
| Sarvam Translate | Dubhashi | Is the third to carry it. The guard compares all three with hers, and the one in least doubt goes on. | [worker/dubhashi.ts:132](worker/dubhashi.ts#L132) |
| Sarvam Prism | Pehredaar | Gives the probability of a yes. Does this translation say what she said? Is this line unfit for a small child? Does this question tell her something she has not said? | [worker/pehredaar.ts:228](worker/pehredaar.ts#L228) |
| Transliterate | Munshi | Turns mera aam, typed in English letters, into मेरा आम. | [worker/sarvam.ts:204](worker/sarvam.ts#L204) |
| Document AI | Munshi | Reads the line a grown-up wrote under each box of the paper sheet. | [worker/munshi.ts:12](worker/munshi.ts#L12) |
| Dictate | Munshi | Writes the message a parent speaks to go with the link: what was meant, so "Tuesday, no, Wednesday" becomes Wednesday, and the same in the language of the one who gets it. | [worker/sarvam.ts:138](worker/sarvam.ts#L138) |
<!-- end -->

## What it does not do

- It writes no story, corrects no words and gives a child no score. The one thing it makes up is a question.
- It copies nobody's voice.
- It has not been tested with the speech of five-year-olds. Until it has, the page asks before each box whose voice it is, and a child's microphone needs a code that a parent gets after signing a consent form. Typing and drawing need none.
- The translated pages have not all been read by a native speaker. Each page that has not says so.
- If Sarvam's latest model refuses, fails or does not answer in time, the box is read by Bulbul v4 Flash. That voice has no feelings, so it gets speed, pitch and loudness only, and her page and his both say that it is plainer.

## How it is built

```
browser   src/       drawing, playing, guessing. The figure moves with the loudness of the voice
server    worker/    one Cloudflare Worker for the pages and the API
storage              one Durable Object for each comic, which erases itself
shared    shared/    word comparison, counting and rules, used by both and by the scripts
evidence  docs/      raw rows, methods, figures
kit       kit/       the listening test for other people's voices
```

A comic has a long random address that is not listed anywhere, and search engines are told to stay out. There is no sign-up, no advertising and no tracking.

[MIT](LICENSE)
