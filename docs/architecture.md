# tolkien-language-and-speech-tools — System Architecture

How the three tools work, with the command that fetches the outside
sources two of them read and the one that builds a web page for a
reading: what each reads, what it does with it, and what it writes. The tools are for Sindarin, an Elvish language of J. R. R.
Tolkien's. For the files, the gates and the tests, see
[`docs/engineering.md`](engineering.md); for every command, see
[`docs/project-commands.md`](project-commands.md); for how the tools are
used to put a text into Sindarin and to speak it, see
[`docs/translating.md`](translating.md) and
[`docs/pronouncing.md`](pronouncing.md).

---

## Table of Contents

- [The Tools](#the-tools)
- [The Outside Sources](#the-outside-sources)
- [The Lookup](#the-lookup)
- [The Sounds](#the-sounds)
- [The Reading](#the-reading)
- [The Listening Page](#the-listening-page)
- [crypto-price-fetchers](#crypto-price-fetchers)
- [Technology Choices](#technology-choices)

---

## The Tools

The repo is one package, with five command lines in `bin/end-user/`: the
three tools, the fetch of the outside sources that two of them read, and
the builder of a listening page, a web page that plays a reading.
Each tool's command line is declared with commander, the package that
reads a command line's options, and does nothing but read its arguments
and files and print or write the result. The work is in a module of the
tool's name in `lib/`, made of functions the tests call directly.

| Tool | Command line | Module |
| ---- | ------------ | ------ |
| The lookup | `bin/end-user/eldamo-lookup.js` | `lib/eldamo-lookup.js` |
| The sounds tool | `bin/end-user/sindarin-sounds.js` | `lib/sindarin-sounds.js` |
| The reading tool | `bin/end-user/sindarin-reading.js` | `lib/sindarin-reading.js`, with `lib/sindarin-sounds.js` |
| The fetch of the outside sources | `bin/end-user/fetch-outside-sources.js` | `lib/fetch-outside-sources.js`, with `lib/outside-sources.js` |
| The builder of a listening page | `bin/end-user/listening-page.js` | `lib/listening-page.js` |

The fetch's command line is declared with commander too, but in its
module, which its start file in `bin/end-user/` runs: the tests run the
whole command with a stand-in for Node's fetch, the function that asks a
web address for a file, and so ask nothing outside the computer.

A module reads no file and prints nothing as it loads: each command line
is the one place where its program starts.

## The Outside Sources

Two of the tools read a file that is another's work. The lookup reads
Eldamo's data file, and the reading tool a Piper voice, which is a model's
file with its settings in a second file. The repo keeps no copy of the
three files, since others hold rights in them
([the manifest](../assets/sindarin/MANIFEST.md#outside-sources) gives
those rights). `lib/outside-sources.js` pins one version of each instead:
the file's address at one commit of the repository that publishes it,
Eldamo's on GitHub and the voice's on Hugging Face, a website that hosts
models, with the file's size and its SHA-256, the checksum that changes
when any byte of a file does. An address at a commit gives the same file
however the repository changes afterwards.

`npm run fetch-outside-sources` puts the three files in
`outside-sources/` at the repo's top folder, which git ignores. For each
file in turn, `runFetchOutsideSources`:

1. keeps the file when one is already there with the pinned SHA-256;
2. otherwise downloads it, through crypto-price-fetchers' time-limited
   fetch, which stops a download that is not complete within the limit
   the command's help gives;
3. refuses a download whose status is not 200, or whose size or SHA-256
   is not the pinned one, and keeps nothing of it;
4. writes the file beside its final name and then renames it, so that a
   run that stops halfway leaves no file a tool would read.

A file that fails does not stop the others: the command goes on to the
next, and ends with exit code 1 when any failed. The lookup's
`--data-file` and the reading tool's `--voice` take the files of that
folder unless they name another, and a tool whose file is not there names
the command that fetches it.

A new version of a source is taken by changing its pins, and its version
and size in the manifest, which a test holds to the pins.

## The Lookup

A translation into Sindarin starts from a dictionary that says where each
word comes from. Eldamo, Paul Strack's lexicon of Tolkien's languages, is
that dictionary, and it publishes all its entries as one xml file,
`eldamo-data.xml`, which the repo fetches rather than keeps
([The Outside Sources](#the-outside-sources)). xml is a text format in which
each thing is an element, with named attributes, that may hold other
elements.

`entriesOf` walks the file once, tag by tag. It keeps each `word` element
whose stage is Sindarin, Noldorin or neo-Sindarin: its attributes, the
word Eldamo recommends instead (its `deprecated` children), its sources
(its `ref` children), the forms those sources attest (their `inflect`
children), and its notes, without their markup. A `word` within another,
which is how the file nests the words of other languages and its rules of
sound change, is taken or left by its own stage.

A lookup then compares a term with each entry as text. `glossMatches`
takes an entry whose English gloss has the term as whole words, and
`wordMatches` one whose Elvish form is the term, with or without the
number that tells entries of one spelling apart and a verb stem's hyphen;
either takes a part of a word when asked. A term is never read as a
regular expression, a pattern for matching text, so no term can make the
lookup run without end. `entriesWith` lists the entries found, Sindarin
first, and leaves out names, phrases and the grammar articles, which the
file keeps as entries of their own, unless names are asked for.

## The Sounds

Sindarin's spelling gives each letter, or pair of letters, one sound, and
a word's stress follows from the weight of its syllables
([The Sounds](pronouncing.md#the-sounds), [Stress](pronouncing.md#stress)).
`soundsOfWord` applies those rules in three moves. It reads the word's
letters into segments, each a vowel or a consonant, taking two letters
that spell one sound together. It finds where each syllable starts and
which one is stressed: the first of two; of more, the second from the end
when that syllable is heavy, else the third. It then writes the segments
out twice: in the International Phonetic Alphabet (IPA), and as the
phoneme codes of the Welsh voice of espeak-ng, a speech synthesizer.

`textAsIpa` and `textAsEspeakCodes` put each word of a text through it
and keep the text's punctuation. A word in the exceptions the caller
hands over, a name spelt by another language's rules, is given the sounds
listed for it.

## The Reading

A reading is made by a neural voice, a Piper voice of Welsh speakers,
which takes a string of sounds rather than spelling, written as
espeak-ng writes the sounds of Welsh ([The Voice](pronouncing.md#the-voice)).
The reading tool makes that string, has the voice speak it, and then
changes the pitch of what was spoken. `lib/sindarin-reading.js` holds
every step that needs no outside program, and the command line runs the
three programs.

1. `spokenRuns` cuts each sentence into runs of words, each ended by its
   mark of punctuation, without the year in brackets or the quotation
   marks. The sounds module gives each run's phoneme codes, and espeak-ng
   prints the codes as IPA.
2. `inWelshVowels` gives the vowels the forms the voice was trained on,
   and `phonemeIds` turns the sounds into the numbers the voice takes.
3. onnxruntime-node, a package that runs such a model, speaks each
   sentence. The command line loads it only when a reading is made, so
   `--help` and a refused argument do not wait for it. `wavOf` joins the
   sentences, with their pauses, as a WAV file, a file of sound that is
   not compressed.
4. `pitchOf` measures the pitch of the recording every 10 milliseconds,
   by how well each stretch of sound matches itself a little later, and
   `riseFactors` works out by how much to raise it at each step: nothing
   in the lower part of the voice's range, the whole rise at its high
   points. `pitchCommands` writes that as commands for ffmpeg, a
   converter of audio, whose `rubberband` filter raises the pitch and
   which then writes the MP3 file.

The figures of a reading, its speaker, pace, pauses and rise, come from a
JSON file, which `readFigures` checks before anything is spoken
([Files on Disk](engineering.md#files-on-disk)).

## The Listening Page

A caption's reading is an audio file, and GitHub's page for an audio file
kept in a repo has no player. A listening page is the web page that plays
it: the README of the caption's project links to the page, on that
project's site on GitHub Pages, the service of GitHub that serves a
repo's web pages
([A Page That Plays the Reading](pronouncing.md#a-page-that-plays-the-reading)).
`buildListeningPage` builds the page for any caption, as a folder for the
project to copy into its repo. It publishes nothing.

The page is `assets/listening-page/index.html`. It holds what is the same
for every caption: its layout, for a light screen and a dark one; one
player with its controls, which plays nothing until its play button is
pressed; the credits of the lexicon and of the voice; and no script. It
keeps a name between `{{` and `}}` where each caption's own value goes,
and the builder takes those values from three files:

- the page file, a JSON file of the page's own words, which
  `readPageWords` checks against `PAGE_SCHEMA`
  ([Files on Disk](engineering.md#files-on-disk));
- the caption's gloss, from which `readCaption` takes the Sindarin
  sentences and the English each renders, each joined by one space;
- the reading, an MP3 file, which is copied beside the page under the
  name the page file gives it.

`pageFrom` writes each value in place of its name, with the characters
HTML reads as markup written as text, so no word of a caption can change
the page's markup. It stops the build when the page asks for a value it
is not given, or is given one it has no place for. The builder reads and
checks all three files before it writes anything, and refuses a folder
that holds a file that is not the build's, so a build never mixes with
other files. It builds again over an earlier build.

## crypto-price-fetchers

crypto-price-fetchers is the owner's repo of code his projects share,
which this repo installs from GitHub. The tools use four of its helpers:
`endQuietlyWhenOutputCloses`, which ends a command line without a stack
trace when the program reading its output stops reading; its reader of
settings files, which checks the reading's figures and a listening page's
words against their schemas;
and, for the fetch of the outside sources, its time-limited fetch, which
stops a download that is not complete in time, and `messageOf`, which
gives the message of whatever a failed step threw. The tests use its
checks of each command line's help and of the repo's tracked files.

## Technology Choices

- **commander** for each command line, so the options a help lists are
  the ones the program parses.
- **No xml package.** Eldamo's file uses few of xml's rules: elements,
  attributes, comments, and sections of plain text marked `CDATA`. The
  lookup reads those itself, in about half a second for the whole file.
- **onnxruntime-node** to run the voice. It is the largest package the
  repo installs, about 290 megabytes; `.npmrc` tells its install to leave
  out the files for graphics cards, which a reading does not use.
- **A fetch command in place of copies.** The lexicon and the voice are
  others' work, so the repo commits neither: it pins a version of each
  and fetches it, and the pinned SHA-256 makes every fetch give the same
  file ([The Outside Sources](#the-outside-sources)).
- **No build step.** The tools run from their source files.
