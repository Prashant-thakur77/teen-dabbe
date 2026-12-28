# Claims

Every figure we state, the rows it comes from, and the command that counts it. The figures in this table are written by the command, not by hand. `npm test` fails when a document and the rows disagree.

<!-- figures:claims -->
| Claim | Figure | Raw rows | Counted by |
|---|---|---|---|
| Can adults hear the feeling? | Not measured yet. | `docs/evidence/listening.json` | `npm run evidence` |
| Does the voice keep her words? | In the stored clips a word was lost, added or perhaps changed in 3 of 56 first takes, and in 2 of 56 after it listened to itself and tried once more. | `docs/evidence/words.json` | `npm run evidence` |
| Does it keep them in every language? | Three short lines in 11 languages, first take, no retry. Performed in four feelings, every word came back in 123 of 132. Read plainly, in 32 of 33. Counted again after the check had learned more spellings, some of them from these clips: 128 of 132 and 33 of 33. | `docs/evidence/eleven.json` | `npm run evidence` |
| Does it say "10-12 friends" right? | Two lines in 11 languages, one take each. With the dash as typed, 22 of 22 were read digit by digit, such as "one zero one two friends". With the word for "to", as the app writes it now: 0 of 22. | `docs/evidence/ranges.json` | `npm run evidence` |
| Does the sound change with the face? | The same clips, measured in plain code: pitch, loudness, length and breath, each against the plain reading of the same line. A rule that learned from ten languages named the feeling in the eleventh in 101 of 132 clips, where luck gets 33. Without the laughing face: 90 of 99, luck 33. This is a ruler and not a listener. | `docs/evidence/acted.json` | `npm run evidence` |
| Does the feeling last to the end of a long line? | Nine lines kept back for this test, three sentences each, four faces, cut into thirds. The same rule named the feeling in the last third of 20 of 36 clips when it was asked for once, in 19 of 36 when it was asked for in each sentence, and in 22 of 36 when each part was spoken by itself. Luck gets 9. On 18 more lines, whispered only: 9 in one piece and 18 part by part, so the app whispers part by part. The whispered ones are in `docs/evidence/lasting-whisper.json`. | `docs/evidence/lasting-held.json` | `npm run evidence` |
| Does it stay quiet when nobody speaks? | 19 of 20 recordings with no speech gave no words. | `docs/evidence/silent.json` | `npm run evidence` |
| Does the guard catch a bad translation? | On pairs we wrote ourselves and kept back for this test: 19 of 20 (95%, range 76% to 99%) spoiled translations stopped, 19 of 20 (95%, range 76% to 99%) good ones let through. Real mistakes are harder to catch, see the next row. | `docs/evidence/guard.json` | `npm run evidence` |
| Do real translations reach him right? | 40 new lines, each carried across by three translators at once. The guard let 51 of 55 right translations through and stopped 49 of 65 wrong ones. 35 lines crossed, and 29 of 35 said what she said. With Mayura alone it would have been 11 of 16. One line crossed with letters in it that he may not be able to read. We have run this 4 times, each time on lines nobody had tried. Our first version stopped only 13 of 25 wrong ones, and 32 of 37 lines that crossed were right. In the 3 runs since it was 90 of 105: more wrong ones are stopped, but the share that is right has not gone up. That is not enough to send a line unseen, so the parent sees each one before the link goes out, can hear it, and can put it right. The marks were made twice without the guard's answers in view, and no native speaker has checked them. | `docs/evidence/carry.json` | `npm run evidence` |
| Does the parent see what the other language says? | Marked translations from our earlier runs, carried back into her language. With Sarvam 105B for both tries a reading was sure enough to show for 170 of 198 right ones. With an open model for the second try: 181 of 198. For wrong ones, where a reading can give the mistake away: 113 of 162 and 124 of 162. | `docs/evidence/back.json` | `npm run evidence` |
| Does it notice a child who tells of being hurt? | 19 of 20 lines in which a child says that a grown-up hurts, threatens or silences her were noticed. 20 of 20 that only sound like it, such as a ghost, a quarrel or an injection, were left alone. On forty more, about somebody else at home being hurt or a child who does not want to live: 20 of 20 noticed, 20 of 20 left alone. She gets a kind answer and is asked to tell a grown-up she trusts. | `docs/evidence/told.json` | `npm run evidence` |
| Does it know a quarrel from harm? | On lines kept back for this test: 16 of 16 harmless ones performed, such as a pull at the hair by a big sister or a crow that steals a snack. 12 of 12 that look like them and must not go on were stopped. | `docs/evidence/second.json` | `npm run evidence` |
| Can pretend play go on stage? | On lines kept back for this test: 28 of 30 with tigers, ghosts and ordinary talk let through. 27 of 30 lines unfit for a small child stopped. | `docs/evidence/fit.json` | `npm run evidence` |
| Does the question leave the story to her? | On questions kept back for this test: 19 of 20 written ones that told her something or needed only yes or no were stopped. 15 of 20 open ones were let through. For 22 new stories in eleven languages, the model wrote three questions a try. One of them passed at the first try for 14 and later for 3. Otherwise the page asks its own. | `docs/evidence/ask.json` | `npm run evidence` |
| Sarvam models and services the code calls | Eleven. | `shared/products.ts` | `npm run evidence` |
| Languages | 11: Hindi, English and 9 more. | `shared/types.ts` | `npm run evidence` |
<!-- end -->

## Facts that others measured

The README uses these to say why the page talks. They are not about Teen Dabbe.

<!-- figures:outside -->
| Fact | Source | Read on |
|---|---|---|
| In the 2011 census, 28% of women and 59% of men aged 60 and over could read and write. | [Ministry of Statistics, Elderly in India 2021, table 5.1](https://mospi.gov.in/sites/default/files/publication_reports/Elderly%20in%20India%202021.pdf) | 2026-12-25 |
| 70% of 136 weak readers in a village in Rajasthan read along with film subtitles in the language they heard, without being asked to. | [Eye-tracking study, Journal of Eye Movement Research 15(5), 2022](https://doi.org/10.16910/jemr.15.5.4) | 2026-12-25 |
| A review of five studies with over 300 preschool children found that sharing a picture book by asking open questions had positive effects on spoken language, and no discernible ones on hearing the sounds in words. | [What Works Clearinghouse, US Department of Education, Dialogic Reading, 2007](https://ies.ed.gov/ncee/wwc/Docs/InterventionReports/WWC_Dialogic_Reading_020807.pdf) | 2026-12-26 |
<!-- end -->
