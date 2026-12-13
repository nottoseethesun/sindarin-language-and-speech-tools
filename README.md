# Tolkien Language and Speech Tools

![In a library on Tol Eressëa, Pengolodh of Gondolin, in robes of blue and purple traced with silver, opens his hand as he answers Ælfwine, who listens from the chair facing him in a traveller's cloak. Books and scrolls fill the shelves around them, a map lies on the table between them, and beyond the carved arches blossom frames the sea and a headland at dusk. Pengolodh is the Elves' great scholar of languages, and other late texts of J. R. R. Tolkien's present him as the author of their histories of tongues; he lives in later days on Tol Eressëa, where Ælfwine, Tolkien's Anglo-Saxon seafarer, brings him questions (glaemscrafu.jrrvf.com). The picture shows the scene of "Dangweth Pengoloð" ("The Answer of Pengolodh"), a text of a few pages in The Peoples of Middle-earth (The History of Middle-earth, vol. XII, pp. 396–402). Ælfwine asks why the languages of the Elves changed over the generations when the Elves themselves never die. Pengolodh answers that change is part of everything in Arda, and that the Elves also reshape their speech on purpose, because they enjoy it as a craft. The text works Tolkien's own ideas about language into his world: his Elves practise and enjoy the same art of word-making that he did, and he hands his theory of language to his most learned character.](./assets/images/pengolodh-answers-aelfwine.jpeg "Tolkien Language and Speech Tools")

*In a library on Tol Eressëa, Pengolodh of Gondolin, in robes of blue and purple traced with silver, opens his hand as he answers Ælfwine, who listens from the chair facing him in a traveller's cloak. Books and scrolls fill the shelves around them, a map lies on the table between them, and beyond the carved arches blossom frames the sea and a headland at dusk. Pengolodh is the Elves' great scholar of languages, and other late texts of J. R. R. Tolkien's present him as the author of their histories of tongues; he lives in later days on Tol Eressëa, where Ælfwine, Tolkien's Anglo-Saxon seafarer, brings him questions ([glaemscrafu.jrrvf.com](https://glaemscrafu.jrrvf.com/)). The picture shows the scene of "Dangweth Pengoloð" ("The Answer of Pengolodh"), a text of a few pages in The Peoples of Middle-earth (The History of Middle-earth, vol. XII, pp. 396–402). Ælfwine asks why the languages of the Elves changed over the generations when the Elves themselves never die. Pengolodh answers that change is part of everything in Arda, and that the Elves also reshape their speech on purpose, because they enjoy it as a craft. The text works Tolkien's own ideas about language into his world: his Elves practise and enjoy the same art of word-making that he did, and he hands his theory of language to his most learned character.*

[![Lint (JS+MD)](https://img.shields.io/github/actions/workflow/status/nottoseethesun/tolkien-language-and-speech-tools/ci.yml?branch=main&label=lint)](https://github.com/nottoseethesun/tolkien-language-and-speech-tools/actions/workflows/ci.yml)
[![Tests (Node 24/26)](https://img.shields.io/github/actions/workflow/status/nottoseethesun/tolkien-language-and-speech-tools/ci.yml?branch=main&label=tests)](https://github.com/nottoseethesun/tolkien-language-and-speech-tools/actions/workflows/ci.yml)
[![Security Audit](https://img.shields.io/github/actions/workflow/status/nottoseethesun/tolkien-language-and-speech-tools/security-audit.yml?branch=main&label=security)](https://github.com/nottoseethesun/tolkien-language-and-speech-tools/actions/workflows/security-audit.yml)

## Overview

Tools for writing and speaking the languages that J. R. R. Tolkien
invented. They cover one of them today: Sindarin, the Elvish language
that he gave the Elves of Middle-earth for their daily speech in *The Lord
of the Rings*. Tolkien left the language unfinished, so a text written in
it today is pieced together from his words and his rules. These tools do
the looking up and the sounding out, and the docs give the method.

- The lookup, `eldamo-lookup`, finds the Sindarin for an English word in
  Eldamo, a lexicon of Tolkien's languages, and shows where each word
  comes from: Tolkien's own writing, or a later writer's.
- The sounds tool, `sindarin-sounds`, writes a Sindarin text as its
  sounds, with each word's syllables and stress.
- The reading tool, `sindarin-reading`, speaks a Sindarin text with a
  neural voice, a model trained on recordings of a person. The voice is a
  Welsh speaker's, since Welsh is the language whose sounds Tolkien
  modelled Sindarin's on.
- The page builder, `listening-page`, writes a web page that plays a
  reading and shows its words, for any project to publish beside a
  caption that it gives in Sindarin.

The repo's worked example is the caption of a README banner, put into
Sindarin and read aloud: [what was chosen for it](docs/banner-caption.md),
and its reading, which [a page of the banner's repo](https://nottoseethesun.github.io/pulsechain-validator-analytics/)
plays.

The tools run on Node, the program that runs JavaScript outside a
browser, and are written for nothing else.

## Table of Contents

- [Install](#install)
  - [What the Repo Does Not Keep](#what-the-repo-does-not-keep)
- [Run](#run)
  - [Look a Word Up](#look-a-word-up)
  - [Write a Text as Its Sounds](#write-a-text-as-its-sounds)
  - [Speak a Text](#speak-a-text)
  - [Build a Page That Plays the Reading](#build-a-page-that-plays-the-reading)
- [Documentation](#documentation)
- [Development](#development)
- [License](#license)

## Install

The tools need Node 24 or newer, and npm, the package manager that comes
with it, which installs the packages they run on. git, the version-control
program, fetches the code from GitHub, the website that hosts it:

```bash
git clone https://github.com/nottoseethesun/tolkien-language-and-speech-tools.git
cd tolkien-language-and-speech-tools
npm ci
```

### What the Repo Does Not Keep

The repo copies nothing that others hold rights in. Two of the tools read
such a file, and the reading tool runs two programs that you install.

| Tool | What it needs |
| ---- | ------------- |
| `eldamo-lookup` | `eldamo-data.xml`, the one file in which Eldamo publishes its lexicon. |
| `sindarin-sounds` | Nothing more. |
| `sindarin-reading` | A Piper voice, a model of Welsh speakers: a file whose name ends in `.onnx`, with its settings in a file of the same name and `.json` after it. espeak-ng, a speech synthesizer, and ffmpeg, a converter of audio, installed on the computer. |

One command fetches the lexicon and the voice, with the voice's settings,
into `outside-sources/` at the repo's top folder, where the two tools look
for them. Git ignores that folder, so no commit holds them:

```bash
npm run fetch-outside-sources
```

The command takes each file from one commit of the repository that
publishes it, and refuses a download whose SHA-256, the checksum that
changes when any byte of a file does, is not the one this repo writes for
it. Run again, it keeps each file that is still as it was fetched and
fetches any other again.
[The manifest](assets/sindarin/MANIFEST.md#outside-sources) gives the
version, the size and the rights of each source. A tool reads another
copy of its file when an option names one: `--data-file` for the lookup,
and `--voice` for the reading tool.

## Run

Each tool is an npm command, run from the repo's top folder, with its
flags after a `--`. Each answers `--help` with its options, examples and
exit codes, as `npm run sindarin-sounds -- --help`.
[`docs/project-commands.md`](docs/project-commands.md) lists every
command.

The lookup and the page builder work in the language that `--language`
names, by its key: one of the languages that `config-example.json`, at
the repo's top folder, defines. It defines `sindarin` today, and names it
as the language taken when the option is left out. A `config.json` of
your own beside it, which git ignores, adds languages and may name
another: [The Languages](docs/architecture.md#the-languages) says what a
language's definition holds.

### Look a Word Up

```bash
npm run eldamo-lookup -- gloss moon
npm run eldamo-lookup -- word talan --notes
```

The first command lists the words whose English meaning has the word
"moon", each with the stage of the language it comes from and Eldamo's
mark for how far it is attested. The second shows the entries of `talan`
with their sources and Eldamo's notes.
[`docs/translating.md`](docs/translating.md) says how to read a listing,
and how a text is put into Sindarin with it.

### Write a Text as Its Sounds

```bash
npm run sindarin-sounds -- text.txt
```

The command prints the Sindarin text of `text.txt` in the International
Phonetic Alphabet, the alphabet in which each symbol stands for one
speech sound: `Ithil` comes out as `ˈi.θil`.
[`docs/pronouncing.md`](docs/pronouncing.md) gives the rules.

### Speak a Text

```bash
npm run sindarin-reading -- --figures assets/sindarin/caption.reading.json --gloss assets/sindarin/caption.gloss.json --exceptions assets/sindarin/caption.names.json --out reading.mp3
```

The command speaks the sentences of the worked example with the fetched
voice and writes `reading.mp3`. The voice does not speak a sentence the
same way twice, so each run is a new take.
[The Steps](docs/pronouncing.md#the-steps) says what each file is, and
what the tool does with it.

### Build a Page That Plays the Reading

```bash
npm run listening-page -- --page assets/sindarin/caption.page.json --gloss assets/sindarin/caption.gloss.json --reading assets/sindarin/caption.reading.mp3 --out ../listening-page
```

GitHub shows no player for an audio file kept in a repo, so a README
cannot play a reading. The command writes a listening page for it, a web
page with a player, the caption's words in Sindarin and in English, and
the sources they were made from: `index.html` and a copy of the reading,
in `listening-page/`, a new folder beside the repo. It publishes nothing.
The folder is copied into the repo of the project the caption belongs to,
whose own build of GitHub Pages, the service of GitHub that serves a
repo's web pages, publishes it.
[A Page That Plays the Reading](docs/pronouncing.md#a-page-that-plays-the-reading)
gives the steps, and the words a page file holds.

## Documentation

- [`docs/translating.md`](docs/translating.md): the method and the rules
  of grammar by which a text is put into Sindarin.
- [`docs/pronouncing.md`](docs/pronouncing.md): Sindarin's sounds and
  stress, and how a spoken reading is made.
- [`docs/banner-caption.md`](docs/banner-caption.md): the worked example,
  and what was chosen for it.
- [`assets/sindarin/MANIFEST.md`](assets/sindarin/MANIFEST.md): the files
  of the worked example, and the outside sources, none of which the repo
  copies, each with its version and its rights.
- [`docs/architecture.md`](docs/architecture.md): how the tools work.
- [`docs/engineering.md`](docs/engineering.md): the files, the gates, the
  tests and CI, the checks GitHub runs on each pull request and each push
  to `main`.
- [`docs/project-commands.md`](docs/project-commands.md): every command,
  with its flags and an example.

## Development

The repo follows the coding standards of LP Ranger, another of the
owner's repos: its `CLAUDE.md` and everything under its `docs/claude/`.
One command runs every check a change must pass, and
[`docs/engineering.md`](docs/engineering.md) says what it runs:

```bash
npm run check
```

## License

Licensed under the MIT License. See [LICENSE](LICENSE) for the full text.
