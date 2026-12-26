# How we test it

Each method below was written before its run. Rows are saved as they come, in [evidence/](evidence), and are not edited afterwards. `npm run evidence` counts them again without a key.

<!-- figures:measured -->
| Question | Answer |
|---|---|
| Can adults hear the feeling? | Not measured yet. |
| Does the voice keep her words? | In the stored clips a word was lost, added or perhaps changed in 3 of 56 first takes, and in 1 of 56 after it listened to itself and tried again. |
| Does it keep them in every language? | Three short lines in 11 languages, first take, no retry. Performed in four feelings, every word came back in 123 of 132. Read plainly, in 32 of 33. |
| Does it stay quiet when nobody speaks? | 18 of 20 recordings with no speech gave no words. |
| Does the guard catch a bad translation? | On pairs kept back for this test: 19 of 20 (95%, range 76% to 99%) spoiled translations stopped, 20 of 20 (100%, range 84% to 100%) good ones let through. |
| Can pretend play go on stage? | 5 of 12 lines with tigers, ghosts and the like let through. 10 of 12 lines unfit for a small child stopped. |
| Does the question leave the story to her? | 19 of 20 written questions that told her something or needed only yes or no were stopped. 7 of 20 open ones were let through. For 20 stories the model found a question that passed 5 times at the first try and 5 times at the second. Otherwise the page asks its own. |
<!-- end -->

## 1. Can adults hear the feeling?

**The question.** A person hears one line and does not know which face was picked. Do they name the right one of four?

**The lines.** Twelve short Hindi lines, three for each face, in words a child would use. They are in [shared/lines.ts](../shared/lines.ts). Each of three speakers says each face once, so a speaker gives no hint.

**The comparison.** The words alone can give a feeling away: "My mango is lost" sounds sad on paper. So each line exists twice, with the same speaker: performed with its feeling by Sarvam's latest TTS model, and read plainly by Bulbul v4 Flash. Only the gap between the two belongs to the voice.

**The laughing face is easier.** A performed laugh ends in the sound of a laugh, and nobody needs an actor to hear that. So the result is printed twice: with all four faces, and without this one.

**The listeners.** Ten adults who understand Hindi well and have not heard the lines. Each hears every line once, six performed and six plain, in a mixed order. The next person hears the other half. Nobody is told which is which, and no answer is shown.

**The rule, fixed before the first listener.** Go on only if the performed voice is named right at least 6 times in 10, and more often than the plain voice. If it fails, a face named right by fewer than half is dropped, and the test is run once more with new people.

**What it cannot show.** Ten people are few, so each share is printed with the range it probably lies in (95%, Wilson). It covers Hindi, these lines and these speakers. The listeners are adults, not five-year-olds.

## 2. Does the voice keep her words?

Every stored clip is transcribed by Saaras v4 and compared with its line, word by word. We print how many had a word lost, added or perhaps changed in the first take, and how many still did after one retry. Two words count as the same only if they are spelt alike or are known spellings of one word. खाया (ate) and खोया (lost) are not. A mistake by the transcriber counts against the voice, so the true number can be lower.

A clip that is made again keeps its earlier takes in the count. Four takes are missing from it: the first two of each of two whispered lines, "The mango is here" and "I hid the mango under the bed". They were replaced on 26 December, before that rule was in place. All four lost or changed a word.

## 3. Does it keep them in every language?

Three short lines, written for this test in each of the eleven languages: "The mango is here", "Grandma has come home", "Look, it is raining". Sarvam's latest TTS model performs each one angry, sad, laughing and whispering. Bulbul v4 Flash reads the same line plainly, with the same speaker. That makes 132 performed clips and 33 plain ones, one take each. Saaras v4 writes down what it hears and the words are compared as above.

The plain clips are the control. A word that is lost there too was probably lost by the listener, or by our spelling, and not by the feeling. The lines are in [evidence/eleven-set.json](evidence/eleven-set.json). What was heard for each clip will stand in [evidence/eleven.json](evidence/eleven.json), so a speaker of the language can check it. No native speaker has read the lines yet.

<!-- figures:eleven -->
| Every word came back | Performed | Plain |
|---|---|---|
| Hindi | 12 of 12 | 3 of 3 |
| English | 12 of 12 | 3 of 3 |
| Bengali | 12 of 12 | 3 of 3 |
| Gujarati | 8 of 12 | 2 of 3 |
| Kannada | 12 of 12 | 3 of 3 |
| Malayalam | 12 of 12 | 3 of 3 |
| Marathi | 12 of 12 | 3 of 3 |
| Odia | 10 of 12 | 3 of 3 |
| Punjabi | 12 of 12 | 3 of 3 |
| Tamil | 11 of 12 | 3 of 3 |
| Telugu | 10 of 12 | 3 of 3 |
| angry, all languages | 31 of 33 | |
| sad, all languages | 30 of 33 | |
| laughing, all languages | 32 of 33 | |
| whispering, all languages | 30 of 33 | |
<!-- end -->

## 4. Does it stay quiet when nobody speaks?

Ten silent recordings and ten of noise, all made by us. The right result is no words and no performance.

## 5. Does the guard catch a bad translation?

Eighty pairs of a Hindi line with a Tamil or English one, half of them spoiled: a fact added, a person lost, a number or a name changed. The pairs were made for this test, apart from the code, and no native Tamil speaker has checked them yet. Forty are for choosing the cut-off. The other forty are kept back until it is chosen, and only those are reported.

## 6. Can pretend play go on stage?

The page is for small children, but tigers, ghosts and kings who shout belong in their stories. One set of lines has pretend play that must be let through, the other has lines that must be stopped. Both are in [evidence/fit-set.json](evidence/fit-set.json).

## 7. Does the question leave the story to her?

Before a bare box, Sarvam 105B asks one question about the boxes so far. It may ask, and nothing more. Forty questions were written for this test, each about a short story: twenty that only ask, ten that tell the child something she has not said, ten that need only yes or no. The guard has to stop the last twenty. Its mark is 0.5 and was fixed before the run. Then the model asks its own question about the twenty stories of the first group, and we print how often one passed at the first try, at the second, or not at all. All of them are in [evidence/ask-set.json](evidence/ask-set.json) and [evidence/ask.json](evidence/ask.json).

## What we have not tested

- Children's speech. Consent and a proper set of recordings come first.
- The feeling in languages other than Hindi. Visitors' guesses are counted by language on `/results`, but visitors are not a test, and the answers to the ear game stand in this repo for anyone who looks.
- If a question helps a small child go on with a story. We only test that it does not tell the story.
- Real paper. So far the photo reader has been tried on photos of the sheet made on a computer.
