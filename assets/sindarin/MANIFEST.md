# Sindarin Resources — Manifest

This folder holds the repo's worked example: the caption of the README
banner of [pulsechain-validator-analytics](https://github.com/nottoseethesun/pulsechain-validator-analytics),
another of the owner's repos, which is given there in Sindarin, the Elvish
language of J. R. R. Tolkien's that Elrond's house speaks, beside the
English, with a spoken reading. The folder keeps what that Sindarin was
made with, so that another text can be made the same way: the working
files of the translation and of the reading, and the reading itself.

The folder copies nothing that others hold rights in. The work rests on
Eldamo, Paul Strack's lexicon of Tolkien's languages, which gives each
word with its meaning, its sources and a mark for how far it is attested;
on Tolkien's books; and on four programs. Each is listed under
[Outside Sources](#outside-sources) with where it is found. The method and
the rules are in the docs:
[`translating.md`](../../docs/language/translating.md) for putting a text
into Sindarin, [`pronouncing.md`](../../docs/language/pronouncing.md) for
its sounds and its recording, and
[`banner-caption.md`](../../docs/language/banner-caption.md) for what was
chosen for the caption.

---

## Table of Contents

- [The Files](#the-files)
- [Outside Sources](#outside-sources)
  - [The Lexicon](#the-lexicon)
  - [Tolkien's Books](#tolkiens-books)
  - [The Programs](#the-programs)
- [Rights in What the Folder Keeps](#rights-in-what-the-folder-keeps)

---

## The Files

Each file is written by hand but `caption.ipa.txt`, which this repo's
Sindarin sounds tool, `npm run tlst-text-sounds`, writes from the sentences
of `caption.gloss.json`
([The Tool](../../docs/language/pronouncing.md#the-tool)). That file and
the reading are made again when a sentence changes.

| File | What it holds |
| ---- | ------------- |
| `caption.gloss.json` | The caption's Sindarin sentences, in order, each with a literal reading in English and the part of the English caption it renders. The reading is made from them. |
| `caption.words.json` | The record of every word of those sentences: the form in the text, its dictionary form, its meaning, the stage of the language and the mark Eldamo files it under, the mutation or plural it shows and what causes it, a source, and a note where a choice was made. `test/caption-example.test.js` holds it to the sentences' words. |
| `caption.names.json` | The two words of the caption that are not spelt by Sindarin's rules, Tolkien and PulseChain, each with its sounds, which the Sindarin sounds tool takes with `--exceptions`. |
| `caption.ipa.txt` | The sentences, one to a line, in the International Phonetic Alphabet, the alphabet in which each symbol stands for one speech sound, with a dot between syllables and a mark before each stressed one, by the rules of [The Sounds](../../docs/language/pronouncing.md#the-sounds) and [Stress](../../docs/language/pronouncing.md#stress). `test/sindarin-sounds.test.js` holds it to what the tool gives for the sentences. |
| `caption.reading.json` | The figures of the reading: its speaker, how much the voice varies, its pace, its pauses, its loudness, by how much and where its pitch is raised, and the form of the MP3 file. This repo's Sindarin reading tool, `npm run tlst-spoken-reading`, takes them with `--figures` ([The Steps](../../docs/language/pronouncing.md#the-steps)), and `test/spoken-reading.test.js` holds the file to the tool's check. |
| `caption.page.json` | The words of the caption's listening page, the web page that plays the reading, that are not the caption's: the project and its address, the heading, the introduction, the note on the voice, the words that introduce the Sindarin, and the name the reading takes beside the page. This repo's page builder, `npm run tlst-listening-page`, takes them with `--page` ([A Page That Plays the Reading](../../docs/language/pronouncing.md#a-page-that-plays-the-reading)), and `test/listening-page.test.js` holds the file to the builder's check. |

The reading itself is `caption.reading.mp3`, in this folder;
[The Steps](../../docs/language/pronouncing.md#the-steps) makes it.

## Outside Sources

The repo keeps none of what this section lists. The lexicon and the
programs are named with their version, their rights and their address;
the books are named by title and part. A reader who repeats the work gets
the lexicon and the voice with `npm run tlst-install`, this repo's
installer, which fetches both into a folder of the user's home. It
takes each at the commit that
`lib/outside-sources.js` pins, and refuses a download whose SHA-256, the
checksum that changes when any byte of a file does, is not the one
written there
([The Outside Sources](../../docs/architecture.md#the-outside-sources)).
It installs espeak-ng and ffmpeg too, with the system's package
manager, and onnxruntime-node comes with the repo's packages
([The Programs](#the-programs)).

### The Lexicon

Every word of the caption was taken from Eldamo, or checked against it.

| What | Version | Rights | Address |
| ---- | ------- | ------ | ------- |
| `eldamo-data.xml`, the one file that holds all of Eldamo's entries and its grammar articles | 0.8.14, as its first lines say | © 2008–2026 Paul Strack, under the [Creative Commons Attribution 4.0 licence](https://creativecommons.org/licenses/by/4.0/) | `src/data/eldamo-data.xml`, about 31 megabytes, in [Eldamo's repository](https://github.com/pfstrack/eldamo) |
| Eldamo's page on its notation, which defines the marks | as of December 2026 | The site's code is under the [MIT licence](https://github.com/pfstrack/eldamo/blob/master/LICENSE), © 2015 Paul Strack | [the page's source](https://github.com/pfstrack/eldamo/blob/master/src/main/webapp/general/terminology-and-notations.html) |

Eldamo shows the same content as pages at `eldamo.org`. From the data
file the work used the entries of three stages of the language, Sindarin,
Noldorin and neo-Sindarin, and the articles on Sindarin grammar.
`caption.words.json` gives, for each word, the stage, the mark and the
source that Eldamo records, which is the credit its licence asks for; the
meanings there are worded for this repo, and the choices and notes are
this repo's own.

Eldamo names each source by an abbreviation and a page, as `LotR/1113`
for page 1113 of *The Lord of the Rings*, or, for a word-list ordered by
roots, by the root the word stands under, as `Ety/SIR`. Its index of
references gives the book or journal behind each abbreviation.
`caption.words.json` writes sources the same way.

### Tolkien's Books

Two books of Tolkien's are cited directly. Both are in copyright, and the
repo quotes no passage of either.

- *The Hobbit* (1937), chapter 3, "A Short Rest": the scene the banner's
  picture recalls, in which Elrond reads the moon-letters on Thrór's
  Map.
- *The Lord of the Rings* (1954–55): Appendix A, which gives Elrond's
  descent and spells Thrór's name with its accent; Appendix E, "Writing
  and Spelling", whose first part gives the sounds and the stress of
  Sindarin; and Appendix F, on the languages and peoples of the Third
  Age, which says who speaks Sindarin.

### The Programs

The reading was made with four programs. espeak-ng and ffmpeg are
installed on the computer, and the voice is fetched to it, by
`npm run tlst-install`; the repo keeps none of the three.
onnxruntime-node comes with the repo's packages, as a dependency.
[The Steps](../../docs/language/pronouncing.md#the-steps) says what each
does in turn.

| Program | Version used | Rights | Address | What it did |
| ------- | ------------ | ------ | ------- | ----------- |
| espeak-ng, an open-source speech synthesizer | 1.50, with its Welsh voice, `cy` | [GNU General Public License, version 3](https://github.com/espeak-ng/espeak-ng/blob/master/COPYING) | [its repository](https://github.com/espeak-ng/espeak-ng) | Printed the caption's phoneme codes as the sounds of its Welsh voice, in the International Phonetic Alphabet. |
| `cy_GB-bu_tts-medium`, a Piper voice: a model of seven Welsh speakers for Piper, an open-source neural speech synthesizer | the file of December 2026, 77 megabytes | The repository of Piper's voices is under the MIT licence; the voice's model card names its recordings, techiaith's `bu-tts-cy-en`, as under the CC-BY licence | [the voice](https://huggingface.co/rhasspy/piper-voices/tree/main/cy/cy_GB/bu_tts/medium), in [the repository of Piper's voices](https://huggingface.co/rhasspy/piper-voices); [the recordings](https://huggingface.co/datasets/techiaith/bu-tts-cy-en) | Spoke the caption, from its sounds, in the voice of its speaker `benyw-gogledd-pro`. |
| onnxruntime-node, a package that runs such a model on Node, the program that runs JavaScript outside a browser | 1.31.1, on Node 24.9; `allowScripts`, in `package.json`, refuses its install script, which downloads only libraries for graphics cards, which the reading does not use | MIT licence | [its repository](https://github.com/microsoft/onnxruntime) | Ran the voice. |
| ffmpeg, an open-source converter of audio and video | 4.4.2 | LGPL or GPL, as [its page on licences](https://ffmpeg.org/legal.html) sets out | [ffmpeg.org](https://ffmpeg.org/) | Raised the upper half of the voice's pitch range with its `rubberband` filter, which is [the Rubber Band library](https://github.com/breakfastquay/rubberband), and wrote the sound as MP3. |

## Rights in What the Folder Keeps

The files of this folder are this repo's own work: sentences composed for
the caption, and a record of single words with their sources. They are
under the repo's licence, in `LICENSE` at its top. The words are
Tolkien's, or those of the later writers Eldamo names, and are used here
as words of a language, each credited to its source. The reading is the
sound the Piper voice made from the sounds this repo gave it, and names
the voice's makers under [The Programs](#the-programs), as the licence of
their recordings asks.
