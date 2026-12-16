# tolkien-language-and-speech-tools — System Architecture

How the three tools work, with the command that installs what they need
beside the package, among it the outside sources two of them read, and
the one that builds a web page for a reading: what each reads, what it does with it, and what it writes. The
tools are for the languages J. R. R. Tolkien invented, and work today in
two of his Elvish ones, Sindarin and Quenya. For the files, the gates and
the tests, see [`docs/engineering.md`](engineering.md); for every
command, see [`docs/project-commands.md`](project-commands.md); for how
the tools are used to put a text into Sindarin and to speak it, see
[`docs/language/translating.md`](language/translating.md) and
[`docs/language/pronouncing.md`](language/pronouncing.md); and for what is Quenya's own,
[`docs/language/quenya.md`](language/quenya.md).

---

## Table of Contents

- [The Tools](#the-tools)
- [The Languages](#the-languages)
- [The Outside Sources](#the-outside-sources)
- [The Installer](#the-installer)
- [The Lookup](#the-lookup)
- [The Sounds](#the-sounds)
- [The Reading](#the-reading)
- [The Listening Page](#the-listening-page)
- [crypto-price-fetchers](#crypto-price-fetchers)
- [Technology Choices](#technology-choices)

---

## The Tools

The repo is one package, with six command lines in `bin/end-user/`: the
three tools, the installer of what the tools need beside the package,
among it the outside sources that two of them read, the builder of a
listening page, a web page that plays a reading, and
`tlst-tolkien-language-and-speech-tools`, whose `--print-readme` prints the
README. The package on npm gives the six as its commands, its bins, and
seven of its modules to a program that imports them, its exports
([Its Fields](publishing-to-npm.md#its-fields)). After npm installs the
package, it runs `bin/after-install.js`, the package's `postinstall`,
which npm 12 runs only when the install allows it
([Its Dependencies](publishing-to-npm.md#its-dependencies)).
Each tool's command line is declared with commander, the package that
reads a command line's options, and does nothing but read its arguments
and files and print or write the result. The work is in a module of the
tool's name in `lib/`, made of functions the tests call directly.

| Tool | Command line | Module |
| ---- | ------------ | ------ |
| The lookup | `bin/end-user/tlst-eldamo-lookup.js` | `lib/eldamo-lookup.js` |
| The sounds tool | `bin/end-user/tlst-text-sounds.js` | `lib/spelling-sounds.js`, with each language's rules: `lib/sindarin-sounds.js` and `lib/quenya-sounds.js`, which `lib/language-sounds.js` gives by language |
| The reading tool | `bin/end-user/tlst-spoken-reading.js` | `lib/spoken-reading.js`, with the sounds tool's modules |
| The installer | `bin/end-user/tlst-install.js` | `lib/install.js`, with the fetch of the outside sources: `lib/fetch-outside-sources.js`, with `lib/outside-sources.js` |
| The builder of a listening page | `bin/end-user/tlst-listening-page.js` | `lib/listening-page.js` |

The installer's command line is declared with commander too, but in its
module, which its start file in `bin/end-user/` runs: the tests run the
whole command with stand-ins, for Node's fetch, the function that asks a
web address for a file, and for the programs the installer looks at and
runs, and so ask nothing
outside the computer.

A module reads no file and prints nothing as it loads: each command line
is the one place where its program starts.

## The Languages

The tools are for the languages Tolkien invented, and work in one of
them at a time. What a tool needs to know of a language is of two kinds.
Its rules, such as how its spelling is sounded, are code. The rest is a
setting, which the repo's settings give for each language under a key,
such as `sindarin`:

| Setting | What it is | Which tool reads it |
| ------- | ---------- | ------------------- |
| `name` | The language's name, such as Sindarin. | The page builder, for the page's title and headings. |
| `tag` | The language's tag as a web page takes one, such as `sjn`, by which a browser and a screen reader know the language of a text. | The page builder, for the caption. |
| `kind` | What kind of language it is, in words that follow its name. | The page builder, for the page's description. |
| `stages` | The stages of the language that Eldamo files its words under, each with Eldamo's code and its name. The first is the language's own: it is listed first, and its grammar articles are the ones printed. | The lookup. |
| `reading` | The figures of a reading that is handed no file of them: its speaker, pace, pauses and rise, held to the schema of such a file ([The Reading](#the-reading)). A language the reading tool does not speak may leave it out. | The reading tool. |

The settings also name, as `language`, the key of the language a tool
works in when it is not told. Each of the three tools, and the page
builder, takes another with `--language`, whose choices are the keys the settings define.

For the lookup and the page builder a language's settings are all it
takes, so either works in any language the settings define. The sounds
tool and the reading tool need more, which is code: the language's rules
of spelling and sound, a module of its own ([The Sounds](#the-sounds)),
and, for a reading, a voice trained on the sounds those rules write
([The Reading](#the-reading)). Two languages have both, Sindarin and
Quenya, the two the shipped settings define. Either tool refuses a
language that has no rules, and names those that have.

The settings are read from two files, as every tool of the owner's
projects reads its settings
([Files on Disk](engineering.md#files-on-disk)). `config-example.json`,
which git keeps at the repo's top folder and the package ships, holds the
shipped defaults and must hold every setting, so no default is written in
a tool's code: it defines Sindarin and Quenya, and names Sindarin as the
language to work in. The user's `config.json` is in
`tolkien-language-and-speech-tools/` in the folder `$XDG_CONFIG_HOME`
names, or in `~/.config` when that is unset, empty or not an absolute
path, a folder of the user's home that
an update of the tools leaves as it is (`settingsFolder`,
`lib/home-folders.js`). It may be missing, and is laid over the shipped
defaults: its `language`
replaces the shipped one, and each language it defines is added to the
shipped ones, or replaces the one of its key whole. So a language whose
words the lookup is to find is added by writing its stages in
`config.json`, with no change to the code.

`readShippedSettings` and `readSettings`, in `lib/languages.js`, hold
each file to `SETTINGS_SCHEMA`, with the repo's reader of settings files
(`lib/settings-file.js`), and refuse a `language` that names no language
defined. A command line whose `config.json` is refused still answers
`--help`, from the shipped defaults, and stops every other run with the
file's problems, one to a line: those the schema finds, or, when it finds
none, a `language` that names no language defined.

## The Outside Sources

Two of the tools read a file that is another's work. The lookup reads
Eldamo's data file, and the reading tool a Piper voice, which is a model's
file with its settings in a second file: one voice for Sindarin and one
for Quenya. The repo keeps no copy of the five files, since others hold
rights in them
([the manifest](../assets/sindarin/MANIFEST.md#outside-sources) gives
those rights, and [the Quenya example's](../assets/quenya/MANIFEST.md#the-voice)
those in its voice). `lib/outside-sources.js` pins one version of each
instead:
the file's address at one commit of the repository that publishes it,
Eldamo's on GitHub and the voices' on Hugging Face, a website that hosts
models, with the file's size and its SHA-256, the checksum that changes
when any byte of a file does. An address at a commit gives the same file
however the repository changes afterwards.

`tlst-install` puts the five files in `outside-sources/`, in `tolkien-language-and-speech-tools/` in the folder
`$XDG_DATA_HOME` names, or in `~/.local/share` when that is unset, empty
or not an absolute path: a
folder of the user's home, which an update of the tools leaves as it is
(`dataFolder`, `lib/home-folders.js`). For each file in turn,
`fetchOutsideSources`, in `lib/fetch-outside-sources.js`:

1. keeps the file when one is already there with the pinned SHA-256;
2. otherwise downloads it, through the repo's time-limited fetch
   (`lib/time-limited-fetch.js`), which stops a download that is not
   complete within 30 minutes (`DOWNLOAD_LIMIT_MS`);
3. refuses a download whose status is not 200, or whose size or SHA-256
   is not the pinned one, and keeps nothing of it;
4. writes the file beside its final name and then renames it, so that a
   run that stops halfway leaves no file a tool would read.

A file that fails does not stop the others: the fetch goes on to the
next, and the installer's check that ends its run counts the files
missing. The lookup's
`--data-file` and the reading tool's `--voice` take the files of that
folder unless they name another, the reading tool the voice pinned for
its text's language, and a tool whose file is not there names the command
that fetches it.

A new version of a source is taken by changing its pins, its version and
size in its manifest, and its address in the `curl` lines of
[Install Manually](install-manually.md#1-fetch-the-lexicon-and-the-voices),
which tests hold to the pins.

## The Installer

After npm installs the package, two parts are left, each needed by some
of the tools alone: the outside sources, which the lookup and the
reading tool read ([The Outside Sources](#the-outside-sources)); and
espeak-ng and ffmpeg, with ffmpeg's `rubberband` filter, which the
reading tool runs ([The Reading](#the-reading)). The command
`tlst-install`, which step 2 of the README's install runs, installs
them. `runInstall`, in `lib/install.js`:

1. looks in the folder of the outside sources for each file with its
   pinned SHA-256, and when any is missing, asks, y or n, before it
   fetches those missing, with `fetchOutsideSources`;
2. runs `espeak-ng --version` and `ffmpeg -hide_banner -filters` to see
   whether each is there, ffmpeg with the filter, and when either is
   missing, asks before it runs the commands that install them on the
   computer's system, which `PROGRAM_INSTALLS` holds: apt's on Linux,
   Homebrew's on macOS and Chocolatey's on Windows
   ([the glossary](glossary.md#programs-and-services)), each in turn,
   even after one that fails, which it names, since a command that fails,
   as an `apt update` that cannot read one of the system's repositories,
   can leave the next one able to work;
3. checks each part again, a line each, and ends with exit code 0 when
   every part is there, after it gives a command to try the tools with,
   `FIRST_TRY`, the lookup of "friend" that the README's step 3 runs, and
   with 1 when any is missing.

It asks nothing about a part that is there, and installs only what the
answer y or yes allows. It installs no program, and says what to do
instead, on a computer that lacks the system's package manager, on a
system that `PROGRAM_INSTALLS` does not name, and on Windows in a
terminal that does not run as administrator, which Chocolatey needs.
The commands of `PROGRAM_INSTALLS` are those of
[Install Manually](install-manually.md#2-install-espeak-ng-and-ffmpeg),
which a test holds to them.

A package manager runs in the terminal, which shows its output and takes
its own questions, such as sudo's for the password. The installer reads
the terminal only while one of its own questions waits for its answer
(`terminalAsker`), so that a package manager reads it alone. A program
installed by a run may be found only in a new terminal, whose PATH names
the folder it was installed in, as on Windows, where espeak-ng's
installer adds its folder to the PATH of new terminals; the check that
ends the run says so when a program is missing.

## The Lookup

A translation into one of Tolkien's languages starts from a dictionary
that says where each word comes from. Eldamo, Paul Strack's lexicon of Tolkien's languages, is
that dictionary, and it publishes all its entries as one xml file,
`eldamo-data.xml`, which the repo fetches rather than keeps
([The Outside Sources](#the-outside-sources)). xml is a text format in which
each thing is an element, with named attributes, that may hold other
elements.

`entriesOf` walks the file once, tag by tag. It keeps each `word` element
whose stage is one of the language's ([The Languages](#the-languages)),
which for Sindarin are Sindarin, Noldorin and neo-Sindarin: its
attributes, the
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
lookup run without end. `entriesWith` lists the entries found, those of
the language's first stage first, and leaves out the grammar articles,
which the file keeps as entries of their own, and, unless names are asked
for, names and phrases.

## The Sounds

Tolkien's spelling of his Elvish languages gives each letter, or pair of
letters, one sound, and a word's stress follows from the weight of its
syllables. The letters and their sounds are a language's own:
Sindarin's are in [`pronouncing.md`](language/pronouncing.md#the-sounds), and
Quenya's in [`quenya.md`](language/quenya.md#the-sounds). The rule of stress is
one for both ([Stress](language/pronouncing.md#stress)).

The code is divided the same way. A language's module, `lib/sindarin-sounds.js`
or `lib/quenya-sounds.js`, holds its letters, the sound each spells, and
what a voice of espeak-ng, a speech synthesizer, calls each sound: the
Welsh voice for Sindarin, and the Finnish one for Quenya, each the voice
the language's neural voice was trained on. It hands them over as one
object of rules, and `lib/language-sounds.js` gives a language's rules by
its key. `lib/spelling-sounds.js` holds what the two share.

Its `soundsOfWord` applies a language's rules in three moves. It reads
the word's letters into segments, each a vowel or a consonant, taking two
letters that spell one sound together. It finds where each syllable
starts and which one is stressed: the first of two; of more, the second
from the end when that syllable is heavy, else the third. It then writes
the segments out twice: in the International Phonetic Alphabet (IPA), and
as the phoneme codes of the rules' voice of espeak-ng.

`textAsIpa` and `textAsEspeakCodes` put each word of a text through it
and keep the text's punctuation. A word in the exceptions the caller
hands over, a name spelt by another language's rules, is given the sounds
listed for it.

## The Reading

A reading is made by a neural voice, a Piper voice, which takes a string
of sounds rather than spelling, written as espeak-ng writes the sounds of
the language the voice was trained on: Welsh for the voice that reads
Sindarin ([The Voice](language/pronouncing.md#the-voice)), and Finnish for the one
that reads Quenya ([The Voice](language/quenya.md#the-voice)). The reading tool
makes that string, has the voice speak it, and then changes the pitch of
what was spoken, when the reading's figures say so.
`lib/spoken-reading.js` holds every step: each that needs no outside
program is a function of its input alone, and `makeReading` takes them in
turn and runs the three programs, for the command line or for a program
that imports the module.

1. `sentencesOf` takes the gloss's sentences in the reading's language,
   or the words the tool is given with `--text` stand as one sentence,
   and `spokenRuns` cuts each into runs of words, each ended by its mark
   of punctuation, without the quotation marks or what stands in round
   brackets, such as a year or a reference. The language's rules give
   each run's phoneme codes, and espeak-ng prints the codes as IPA, with
   the voice of its own that the rules are written for.
2. `inVoiceForms` gives the sounds the forms the Piper voice was trained
   on, which for the Welsh voice changes some vowels (`inWelshVowels`)
   and for the Finnish one changes nothing. `speakerOf` checks that the
   Piper voice was trained on that voice of espeak-ng's, and finds the
   reading's speaker among the voice's, or none for a voice of one
   speaker. `phonemeIds` turns the sounds into the numbers the voice
   takes.
3. onnxruntime-node, a package that runs such a model, speaks each
   sentence. `makeReading` loads it only when it speaks, so `--help`, a
   refused argument and a program that imports the module do not wait for
   it. `wavOf` joins the
   sentences, with their pauses, as a WAV file, a file of sound that is
   not compressed.
4. `pitchOf` measures the pitch of the recording every 10 milliseconds,
   by how well each stretch of sound matches itself a little later, and
   `riseFactors` works out by how much to raise it at each step: nothing
   in the lower part of the voice's range, the whole rise at its high
   points. `pitchCommands` writes that as commands for ffmpeg, a
   converter of audio, whose `rubberband` filter raises the pitch and
   which then writes the MP3 file.

With `--play`, `playReading` plays the reading once it is written, with
ffplay, the player that comes with ffmpeg, on the computer's sound
device and with no window; with `--out` left out, the reading is
written in a temp folder of its own, which is removed once it is
played. ffplay ends with exit code 0 even when it cannot open the file
or a sound device, and prints nothing when it plays, so what it prints
is taken as its failure.

The figures of a reading, its speaker, pace, pauses and rise, come from
the JSON file the tool is handed with `--figures`, which `readFigures`
checks before anything is spoken
([Files on Disk](engineering.md#files-on-disk)), or, when it is handed
none, from the language's `reading` in the settings, which their check
holds to the same schema, `FIGURES_SCHEMA`
([The Languages](#the-languages)); `figuresFor` takes one or the other.

## The Listening Page

A caption's reading is an audio file, and GitHub's page for an audio file
kept in a repo has no player. A listening page is the web page that plays
it: the README of the caption's project links to the page, on that
project's site on GitHub Pages, the service of GitHub that serves a
repo's web pages
([A Page That Plays the Reading](language/pronouncing.md#a-page-that-plays-the-reading)).
`buildListeningPage` builds the page for any caption, as a folder for the
project to copy into its repo. It publishes nothing.

The page is `assets/listening-page/index.html`. It holds what is the same
for every caption: its layout, for a light screen and a dark one; one
player with its controls, which plays nothing until its play button is
pressed; the credit of the lexicon; and no script. It keeps a name
between `{{` and `}}` where each caption's own value goes. The builder
takes the language's name, its tag and its kind from the settings
([The Languages](#the-languages)), and the other values from three files:

- the page file, a JSON file of the page's own words, the credit of the
  reading's voice among them, which `readPageWords` checks against
  `PAGE_SCHEMA` ([Files on Disk](engineering.md#files-on-disk));
- the caption's gloss, from which `readCaption` takes the sentences in
  the language, each under the language's key, and the English each
  renders, each joined by one space;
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
which this repo installs from npm as a development package. The tools
import nothing from it, since npm installs no development package for
those who install the tools: the four of its helpers they use are copies
in `lib/`, cut to what the tools use. `lib/closed-output.js` ends a
command line without a stack trace when the program reading its output
stops reading; `lib/settings-file.js` and `lib/settings-schema.js` check
the repo's settings, the reading's figures and a listening page's words
against their schemas; and, for the fetch of the outside sources,
`lib/time-limited-fetch.js` stops a download that is not complete in
time, and `lib/message-of.js` gives the message of whatever a failed step
threw. The tests use its checks of each command line's help and of the
repo's tracked files, and the lint its runners of actionlint and zizmor.

## Technology Choices

- **commander** for each command line, so the options a help lists are
  the ones the program parses.
- **No xml package.** Eldamo's file uses few of xml's rules: elements,
  attributes, comments, and sections of plain text marked `CDATA`. The
  lookup reads those itself, in about a second for the whole file.
- **onnxruntime-node** to run the voice. It is the largest package the
  repo installs, about 290 megabytes, and ships the library that runs the
  voice on the processor; `allowScripts`, in `package.json`, refuses its
  install script ([Its Dependencies](publishing-to-npm.md#its-dependencies)).
- **npm 12**, which installs no dependency from git or a url and runs no
  install script the repo has not allowed
  ([Building with npm 12](publishing-to-npm.md#building-with-npm-12)).
- **A fetch in place of copies.** The lexicon and the voice are
  others' work, so the repo commits neither: it pins a version of each
  and fetches it, and the pinned SHA-256 makes every fetch give the same
  file ([The Outside Sources](#the-outside-sources)).
- **No build step.** The tools run from their source files.
