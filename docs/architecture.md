# sindarin-language-and-speech-tools — System Architecture

How the three tools work: what each reads, what it does with it, and what
it writes. The tools are for Sindarin, an Elvish language of J. R. R.
Tolkien's. For the files, the gates and the tests, see
[`docs/engineering.md`](engineering.md); for every command, see
[`docs/project-commands.md`](project-commands.md); for how the tools are
used to put a text into Sindarin and to speak it, see
[`docs/translating.md`](translating.md) and
[`docs/pronouncing.md`](pronouncing.md).

---

## Table of Contents

- [The Tools](#the-tools)
- [The Lookup](#the-lookup)
- [The Sounds](#the-sounds)
- [The Reading](#the-reading)
- [crypto-price-fetchers](#crypto-price-fetchers)
- [Technology Choices](#technology-choices)

---

## The Tools

The repo is one package, with three command lines in `bin/end-user/`.
Each is declared with commander, the package that reads a command line's
options, and does nothing but read its arguments and files and print or
write the result. The work is in a module of the tool's name in `lib/`,
made of functions the tests call directly.

| Tool | Command line | Module |
| ---- | ------------ | ------ |
| The lookup | `bin/end-user/eldamo-lookup.js` | `lib/eldamo-lookup.js` |
| The sounds tool | `bin/end-user/sindarin-sounds.js` | `lib/sindarin-sounds.js` |
| The reading tool | `bin/end-user/sindarin-reading.js` | `lib/sindarin-reading.js`, with `lib/sindarin-sounds.js` |

A module reads no file and prints nothing as it loads: each command line
is the one place where its program starts.

## The Lookup

A translation into Sindarin starts from a dictionary that says where each
word comes from. Eldamo, Paul Strack's lexicon of Tolkien's languages, is
that dictionary, and it publishes all its entries as one xml file,
`eldamo-data.xml`, which the user fetches. xml is a text format in which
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

## crypto-price-fetchers

crypto-price-fetchers is the owner's repo of code his projects share,
which this repo installs from GitHub. The tools use two of its helpers:
`endQuietlyWhenOutputCloses`, which ends a command line without a stack
trace when the program reading its output stops reading, and its reader
of settings files, which checks the reading's figures against their
schema. The tests use its checks of each command line's help and of the
repo's tracked files.

## Technology Choices

- **commander** for each command line, so the options a help lists are
  the ones the program parses.
- **No xml package.** Eldamo's file uses few of xml's rules: elements,
  attributes, comments, and sections of plain text marked `CDATA`. The
  lookup reads those itself, in about half a second for the whole file.
- **onnxruntime-node** to run the voice. It is the largest package the
  repo installs, about 290 megabytes; `.npmrc` tells its install to leave
  out the files for graphics cards, which a reading does not use.
- **No build step.** The tools run from their source files.
