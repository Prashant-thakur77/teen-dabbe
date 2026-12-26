# Can people hear the feeling?

A voice can be told to sound angry. This kit checks if listeners hear "angry". They do not know what the voice was told, and they hear a plain reading of other lines mixed in, so you can see what the feeling adds.

![The three screens a listener sees: a question about the language, a line to play with four feelings to choose from, and a thank-you](page.png)

## Run it

You need Node 22.18 or newer, and `npm install` once in this repository.

1. **Make the clips.** Put your lines in a CSV file like [lines.csv](lines.csv), with the columns `id, text, lang, feeling, voice`. Put `SARVAM_API_KEY` in `.env`. Then:
   ```
   node kit/run.ts make kit/lines.csv
   ```
   Each line is made twice with the same speaker: `a1.a` with the feeling, `a1.b` without. Listen to them before anyone else does.
2. **Ask people.** This opens a page for every phone in the same Wi-Fi:
   ```
   node kit/run.ts serve kit/lines.csv
   ```
3. **Count.**
   ```
   node kit/run.ts report kit/lines.csv --mark 0.6
   ```
   Decide the mark before the first person listens, not after you see the table.

**Changing a line:** run `make` again, and its clips are made again. If people have already heard the line, give it a new id, so that their answers are not counted for the new words.

**Your own voice, or another company's:** skip step 1. Put your files in `lines.test/`, named `a1.a.mp3` (with the feeling) and `a1.b.mp3` (without). Any words can be feelings then. mp3, wav, m4a and ogg work.

**The feeling in step 1** comes from Sarvam's latest TTS model if `EXPRESSIVE_TTS_MODEL` is set in `.env`. If it is not set, it comes from Bulbul v4 Flash with its speed, pitch and loudness changed. That works with any key.

## How it stays fair

- Each person hears each line once, half of every feeling from each side. The next person hears the other half.
- The page never learns which clip has the feeling, and the clip addresses say nothing.
- The buttons open after the line has started, so nobody can tap through in silence.
- No right or wrong is shown.
- People who stop early or do not know the language are counted, and left out of the result.

## What the result shows, and what it does not

It shows how often these listeners named the feeling you meant, for these lines and these speakers. With four feelings, guessing gets 25%. The report prints a range next to each share, because ten people are few.

It does not show that a voice is pleasant or natural, or that it works for other lines, languages or ages. It gives no verdict before each side has 60 guesses. With eight lines that takes 15 listeners.

## What is saved

`lines.test/listeners.jsonl` and `answers.jsonl`: a random number for each listener, whether they know the language, and their answers. No names, no recordings, no addresses.
