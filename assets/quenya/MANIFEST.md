# Quenya Resources — Manifest

This folder holds the repo's second worked example: the caption of this
repo's own README banner, which is given there in Quenya, the High-elven
language of J. R. R. Tolkien's in which his Elves kept their lore, beside
the English, with a spoken reading. The folder keeps what that Quenya was
made with, so that another text can be made the same way: the working
files of the translation and of the reading, and the reading itself.

The folder copies nothing that others hold rights in. The lexicon and the
programs the work rests on are those of the first worked example, and
[its manifest](../sindarin/MANIFEST.md#outside-sources) lists them. This
manifest lists what is this example's own: its voice, and the text the
banner's picture is of. [`docs/language/quenya.md`](../../docs/language/quenya.md) gives
the sounds, the voice and what was chosen for the caption.

---

## Table of Contents

- [The Files](#the-files)
- [Outside Sources](#outside-sources)
  - [The Voice](#the-voice)
  - [The Texts](#the-texts)
- [Rights in What the Folder Keeps](#rights-in-what-the-folder-keeps)

---

## The Files

Each file is written by hand but the reading, which this repo's reading
tool, `npm run spoken-reading`, makes from the sentences of
`caption.gloss.json` ([The Steps](../../docs/language/quenya.md#the-steps)). The
reading is made again when a sentence changes.

| File | What it holds |
| ---- | ------------- |
| `caption.gloss.json` | The caption's Quenya sentences, in order, each with a literal reading in English and the part of the English caption it renders. The README's caption, the reading and the listening page are made from them. What stands in round brackets is a name or a reference kept as it is written elsewhere, which the reading leaves out. `test/readme-banner-caption.test.js` holds the README's caption to them. |
| `caption.words.json` | The record of every word of those sentences outside their brackets: the form in the text, its dictionary form, its meaning, the stage of the language and the mark Eldamo files it under, the ending it shows and what that says, a source, and a note where a choice was made. `test/caption-example.test.js` holds it to the sentences' words. |
| `caption.names.json` | The two names of the caption that are not spelt by Quenya's rules, Tolkien and Ælfwine, in the forms the sentences give them, each with its sounds, which the sounds tool and the reading tool take with `--exceptions`. |
| `caption.reading.json` | The figures of the reading: no speaker, since the voice has one alone; how much the voice varies, its pace, its pauses and its loudness; no rise of its pitch; and the form of the MP3 file. The reading tool takes them with `--figures`, and `test/spoken-reading.test.js` holds the file to the tool's check. |
| `caption.page.json` | The words of the caption's listening page, the web page that plays the reading, that are not the caption's: the project and its address, the heading, the introduction, the note on the voice, the voice's name, address and credit, the words that introduce the Quenya, and the name the reading takes beside the page. The page builder, `npm run listening-page`, takes them with `--page`, and `test/readme-banner-caption.test.js` holds the README's link to the heading. |

The reading itself is `caption.reading.mp3`, in this folder.

## Outside Sources

The repo keeps none of what this section lists.
`npm run fetch-outside-sources` fetches the voice, with the first
example's, into `outside-sources/` at the repo's top folder
([The Outside Sources](../../docs/architecture.md#the-outside-sources)).

### The Voice

The reading was made with the four kinds of program the first example's
was ([The Programs](../sindarin/MANIFEST.md#the-programs)): espeak-ng,
here with its Finnish voice, `fi`, which printed the caption's phoneme
codes as sounds; a Piper voice, which is this example's own; onnxruntime-node,
which ran it; and ffmpeg, which wrote the MP3 file and changed no pitch.

| Program | Version used | Rights | Address | What it did |
| ------- | ------------ | ------ | ------- | ----------- |
| `fi_FI-harri-medium`, a Piper voice: a model of one Finnish speaker for Piper, an open-source neural speech synthesizer | the file of December 2026, 63 megabytes | The repository of Piper's voices is under the MIT licence; the voice's model card names its recordings, the Finnish Single Speaker Speech Dataset, as under the CC0 licence | [the voice](https://huggingface.co/rhasspy/piper-voices/tree/main/fi/fi_FI/harri/medium), in [the repository of Piper's voices](https://huggingface.co/rhasspy/piper-voices); [the recordings](https://www.kaggle.com/bryanpark/finnish-single-speaker-speech-dataset) | Spoke the caption, from its sounds. |

### The Texts

The caption names the text its picture is of, and cites a site for who
the two in the picture are. The repo quotes no passage of either.

- *The Peoples of Middle-earth* (1996), volume XII of *The History of
  Middle-earth*, edited by Christopher Tolkien, pages 396 to 402:
  "Dangweth Pengoloð", the answer of Pengolodh to Ælfwine, who asked why
  the tongues of the Elves changed. The book is in copyright.
- Glǽmscrafu, a site of texts in Tolkien's languages with their
  readings, at <https://glaemscrafu.jrrvf.com/>.

## Rights in What the Folder Keeps

The files of this folder are this repo's own work: sentences composed for
the caption, and a record of single words with their sources. They are
under the repo's licence, in `LICENSE` at its top. The words are
Tolkien's, or those of the later writers Eldamo names, and are used here
as words of a language, each credited to its source. The reading is the
sound the Piper voice made from the sounds this repo gave it, and names
the voice's makers under [The Voice](#the-voice).
