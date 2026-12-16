# Sindarin — Pronouncing and Recording a Text

Sindarin, an Elvish language of J. R. R. Tolkien's, is written in a
spelling Tolkien designed so that each letter, or pair of letters, has one
sound. He set its rules out in Appendix E of *The Lord of the Rings*. This
repo's worked example, the caption of a README banner
([`banner-caption.md`](banner-caption.md)), has a spoken reading, which a
program made by those rules. This
doc gives the rules, the tool that applies them, and the steps that turn
a Sindarin text into an audio file, for the next reading.

[`translating.md`](translating.md) says how a text is put into Sindarin,
[`banner-caption.md`](banner-caption.md) what was chosen for the banner's
caption, and [the manifest](../../assets/sindarin/MANIFEST.md) which files
`assets/sindarin/` keeps and which outside programs and sources the work
used.

---

## Table of Contents

- [The Sounds](#the-sounds)
  - [Consonants](#consonants)
  - [Vowels and Diphthongs](#vowels-and-diphthongs)
- [Stress](#stress)
- [The Reading](#the-reading)
  - [The Voice](#the-voice)
  - [The Tool](#the-tool)
  - [What Is Not Spoken](#what-is-not-spoken)
  - [The Steps](#the-steps)
  - [A Page That Plays the Reading](#a-page-that-plays-the-reading)
- [Tips](#tips)

---

## The Sounds

A reader who knows only English says most Sindarin words wrongly, since
several letters have other values than in English: `c` is always k, and
`dh` is the sound of "th" in "this". The tables below give each spelling
with its sound in the International Phonetic Alphabet (IPA), the alphabet
in which each symbol stands for one speech sound, as Appendix E describes
it.

### Consonants

The letters `p`, `b`, `t`, `d`, `m`, `n`, `l`, `v`, `w` and `h` sound as
in English. The rest:

| Spelling | IPA | Sound |
| -------- | --- | ----- |
| `c` | k | Always k, before any vowel. |
| `g` | ɡ | Always as in "get". |
| `ch` | x | As in Scottish "loch". |
| `th` | θ | As in "thin". |
| `dh` | ð | As in "this". |
| `f` | f, v | f, but v at the end of a word and before a consonant. |
| `ph` | f | f; between vowels, a long f. |
| `s` | s | Always as in "so", never z. |
| `r` | r | Trilled, wherever it stands. |
| `lh`, `rh` | ɬ, r̥ | l and r without voice. |
| `hw` | ʍ | w without voice, as in a northern English "white". |
| `ng` | ŋ, ŋɡ | As in "sing" at the start or end of a word, as in "finger" within it. |
| `i` | j | At the start of a word before a vowel, the y of "yes". |

A consonant written twice is held longer: `ll` in `edhellen`.

### Vowels and Diphthongs

Sindarin has six vowels, each short or long. A long vowel is the short
one held longer, with no change of sound; an acute accent marks it (`ú`),
and a circumflex (`î`) marks one held longer still, in a word of one
syllable.

| Spelling | IPA | Sound |
| -------- | --- | ----- |
| `a` | a | As in "father", short. |
| `e` | ɛ | As in "bed". |
| `i` | i | As in "machine", short. |
| `o` | ɔ | As in "for", short. |
| `u` | u | As in "brute", short. |
| `y` | y | The u of French "lune". |

Six pairs of vowels are diphthongs, one syllable each, with the weight on
the first vowel: `ae`, `ai`, `ei`, `oe`, `ui` and `au`, which is written
`aw` at the end of a word. Appendix E allows `ae` and `oe` to be said as
`ai` and `oi`. Eldamo, the lexicon of Tolkien's languages that
[`translating.md`](translating.md#the-lexicon) introduces, adds a seventh
in its article on pronunciation, `eu`, which is rare. Every other pair of
vowels is two syllables: `siria` is si-ri-a.

## Stress

Where the stress falls decides how a word sounds as much as its letters
do, and Sindarin's rule is not English's. It turns on the weight of a
syllable. A syllable is heavy when its vowel is long or a diphthong, or
when two or more consonants follow the vowel; otherwise it is light.

- A word of two syllables is stressed on the first: `Íthil`.
- A longer word is stressed on the second syllable from the end when
  that syllable is heavy: `edhéllen`, `Imládris`.
- Otherwise it is stressed on the third from the end: `híriol`,
  `Bérian`.

The accents in those examples mark stress, not length. Three points of
counting, from Appendix E and Eldamo's article on stress:

- `th`, `dh` and `ch` are one consonant each, so a single one of them
  after a short vowel leaves the syllable light.
- A doubled consonant is two, and so is `ph` between vowels.
- A single `m` between vowels counts as two, since it comes from an
  older `mb` or `mm`.

Tolkien gave no rule for a second, weaker stress. From the metre of two
of his poems, Eldamo's article deduces one on every second syllable
before and after the main stress, and the tool follows it.

## The Reading

A reading by a person who has learned the rules is the better one. Where
there is none, a speech synthesizer, a program that turns text into
speech, gives every word its sounds as the rules have them. The worked
example's reading is made by a neural voice, a model trained on recordings of a
person, which sounds like that person: a Welsh one, since Welsh is the
language whose sounds Tolkien modelled Sindarin's on, and a Welsh
speaker's intonation suits it. Four outside programs take part:

- espeak-ng, an open-source speech synthesizer run from a terminal, which
  speaks either a text in a language it knows or a string of phoneme
  codes, its names for single sounds, written in plain letters, and which
  can print the sounds in place of speaking them;
- a Piper voice, a model of one language's speakers made for Piper, an
  open-source neural speech synthesizer;
- onnxruntime-node, a package for Node, the program that runs JavaScript
  outside a browser, which runs such a model;
- ffmpeg, an open-source program, run from a terminal, that converts
  audio and video from one format to another and changes their sound.

[The manifest](../../assets/sindarin/MANIFEST.md#the-programs) gives the
version, the rights and the address of each.

### The Voice

The voice that is heard is the Piper voice `cy_GB-bu_tts-medium`, which
holds seven Welsh speakers; the reading uses `benyw-gogledd-pro`, a
woman from North Wales. A Piper voice does not read spelling. It takes a
string of sounds in IPA, written as espeak-ng writes the sounds of that
language, since that is what it was trained on. So the reading is made
in two moves: the tool below writes each word as phoneme codes for
espeak-ng's Welsh voice, `cy`, and espeak-ng prints those codes as the
IPA that the Piper voice takes. espeak-ng's own list of languages has had
a Sindarin voice, `sjn`, since version 1.51; version 1.50, the one on the
computer the reading was made on, has none, and a Piper voice for Welsh
is trained on the Welsh voice's sounds in any case.

espeak-ng reads a word between `[[` and `]]` as codes, with `'`
before the vowel of the stressed syllable and `,` before one with the
weaker stress. The codes of the Welsh voice for Sindarin's sounds:

| Sindarin | Codes |
| -------- | ----- |
| `a`, `e`, `i`, `o`, `u` | `a`, `E`, `i`, `O`, `u`; a long vowel adds `:` |
| `y` | `i`, since the Welsh voice has no sound for it |
| `ae`, `ai`, `ei`, `oe`, `ui`, `au`, `eu` | `AY`, `aI`, `Ej`, `OY`, `uI`, `aU`, `eU` |
| `c`, `g`, `ch`, `th`, `dh` | `k`, `g`, `x`, `T`, `D` |
| `lh`, `rh`, `hw`, `ng` | `l#`, `hr`, `hw`, `N` |
| a doubled consonant | its code and `:` |

`AY` and `OY` are the Welsh voice's own `ae` and `oe`. Two vowels that
are two syllables take a `|` between their codes, or espeak-ng may join
them.

### The Tool

Working out the sounds and the stress of every word by hand is slow, and
a slip is not seen until the text is heard. `npm run tlst-text-sounds`,
this repo's command line for a writer who has a Sindarin text in a file,
applies the rules of [The Sounds](#the-sounds) and [Stress](#stress) to
each word and prints the text in one of three forms: in IPA, with a dot
between syllables and the marks `ˈ` and `ˌ` before the stressed ones;
in the codes of the Welsh voice, each word between `[[` and `]]`; or
as JSON, a text format for data that programs read, one object for each
word with its IPA, its codes, its count of syllables and the number of its
stressed syllable. [The command
list](../project-commands.md#the-tools) gives its options, and its
rules are in `lib/sindarin-sounds.js`. With `--language quenya` it
applies Quenya's rules, which [`quenya.md`](quenya.md#the-sounds) gives.

Six things the tool decides that the rules leave open:

- It converts every word by Sindarin's rules unless a file given with
  `--exceptions` lists the word, with its IPA and its codes.
  `assets/sindarin/caption.names.json` lists the two names of the
  banner's caption that are spelt by English rules, Tolkien and
  PulseChain. Without the file, such a name is converted as if it were
  Sindarin, with no warning, when the rules cover its letters.
- Eighteen short words take no stress, since they lean on the word
  after them: the articles `i` and `in`, `a`, `ah` and `ar` (and),
  `e` (he), `en` (of the), `ir` (when), `sui` (as), and the
  prepositions `na`, `nan`, `nu`, `mi`, `vi`, `po`, `bo`, `o`
  and `an`. Every other word of one syllable is stressed.
- `eu` is a diphthong, with the six of Appendix E.
- A long vowel and one with a circumflex come out alike, as the vowel's
  sound with one mark of length: neither the IPA nor the codes the tool
  writes tell the two lengths apart.
- An apostrophe, which marks a lost `g`, is passed over.
- A word with a letter the rules do not cover stops the run, with exit
  code 1 and the word named.

### What Is Not Spoken

A written caption holds marks and figures that a reading leaves out.
Before the text is written as codes, whatever stands in round brackets is
taken out: in the example the year, `(1937)`, which a voice would read as
a figure in Welsh, and in another caption a reference or a name given a
second way. The quotation marks are taken out too. The commas and full stops stay, and a colon is given as
a comma: the voice pauses at each. Question marks and exclamation marks
stay as well.

### The Steps

The reading is made by `npm run tlst-spoken-reading`, this repo's command
line for a writer who has the voice's file, espeak-ng and ffmpeg on their
computer: it speaks the Sindarin sentences of a gloss file with the Piper
voice, raises the upper part of the voice's pitch range, and writes the
MP3 file. [The command list](../project-commands.md#the-tools) gives
its options. The voice's file is not in the repo:
`npm run tlst-install`, this repo's installer of what its tools need
beside the package, fetches it, with its settings file, into a folder
of the user's home, where the tool takes it
([The Outside Sources](../architecture.md#the-outside-sources)), and
[the manifest](../../assets/sindarin/MANIFEST.md#the-programs) gives its
rights. The figures of the example's reading, its speaker,
pace, pauses and rise, are in `assets/sindarin/caption.reading.json`,
which the tool reads and checks, so that none is written in its code.

```bash
npm run tlst-install
node bin/end-user/tlst-text-sounds.js ~/sindarin/sentences.txt --exceptions assets/sindarin/caption.names.json > assets/sindarin/caption.ipa.txt
npm run tlst-spoken-reading -- --figures assets/sindarin/caption.reading.json --gloss assets/sindarin/caption.gloss.json --exceptions assets/sindarin/caption.names.json --out assets/sindarin/caption.reading.mp3
```

The first command fetches the voice, unless it is already there. The
second writes the caption's file of sounds from `sentences.txt`, the
`sindarin` values of `assets/sindarin/caption.gloss.json` written one to
a line by hand, a working file kept in a folder outside the repo, here
`~/sindarin/`. It runs the sounds tool with `node`, not through npm,
since npm before version 12 prints the command it runs ahead of the
command's output, which would go into the file. The third command makes the reading, in five
steps:

1. It takes each sentence without its year and quotation marks
   ([What Is Not Spoken](#what-is-not-spoken)), and writes each run of
   words between two marks of punctuation as phoneme codes, as the sounds
   tool does.
2. It has espeak-ng print each run's codes as IPA, with
   `espeak-ng -v cy -q --ipa`, which prints `ˈɛlrɔnd bɔ i dˈalan` for
   the caption's first four words, and puts each mark of punctuation back
   after its run.
3. It gives the vowels the forms the Welsh voice was trained on: the long
   `ɛː`, `ɔː` and `aː` as `eː`, `oː` and `ɑː`; the short `i` and `u`
   as `ɪ` and `ʊ`; `uɪ` as `uɨ`; and `ɛj` as `ɛɪ`.
4. It speaks each sentence with the Piper voice, which onnxruntime-node
   runs. The voice's input is the sentence's sounds, one character at a
   time, each followed by the voice's pad, `_`, between its start mark,
   `^`, and its end mark, `$`. The figures name the speaker
   (`speaker`), how much the voice varies its sounds and their lengths
   (`noise`, `length_noise`), and its pace (`pace`), where 1 is the
   voice's own and a higher figure is slower. The sentences are joined
   with silence before the first and after each
   (`silence_before_seconds`, `silence_after_sentence_seconds`), and the
   loudest sample is set to a share of full scale (`peak`).
5. It raises the upper part of the voice's pitch range, and writes the
   file. The pitch is measured every 10 milliseconds. Where it is at or
   below the pitch that the share `rise_from` of the voiced moments fall
   below, it is left as it is; where it is at or above the one that the
   share `rise_full_at` of them fall below, it is raised by `rise`, 0.2
   for 20%; between the two the rise is a straight ramp, smoothed over 50
   milliseconds. ffmpeg's `rubberband` filter makes the change, with
   `pitchq=consistency` and `formant=preserved`, which keeps the colour
   of the voice as its pitch rises, on frames of 256 samples
   (`asetnsamples`), from a list of commands, one for each 10
   milliseconds (`asendcmd`). With a `rise` of 0 the filter is left
   out. ffmpeg then writes the file as MP3, the audio format that
   browsers and players open without added software, with one channel
   (`mp3_kilobits`, `mp3_samples_per_second`).

The voice does not speak a sentence the same way twice: `noise` and
`length_noise` set how much it varies. So a reading made again is a new
take, with the same sounds and other turns of pitch and pace, and is
listened to before it replaces the one the repo keeps.

In the reading the repo keeps, step 5 left the voice's median pitch
where it was, 208 Hz before and 212 Hz after, and raised its highest
pitches by a fifth: the pitch that 95 of each 100 voiced moments fall
below went from 298 to 356 Hz, and the one that 99 fall below from 345 to
416 Hz.

### A Page That Plays the Reading

A README cannot play the reading: GitHub's page for an audio file kept in
a repo has no player. So the README of the project a caption belongs to
links to a listening page, a web page with a player, on the project's own
site on GitHub Pages, the service of GitHub that serves a repo's web
pages. `npm run tlst-listening-page`, this repo's command line for a writer
who has a caption's gloss and its reading, builds that page: it writes
`index.html` and a copy of the reading into a folder.
[The command list](../project-commands.md#the-tools) gives its options, and
[The Listening Page](../architecture.md#the-listening-page) says what the
page holds.

The page's own words, those that are neither the caption's nor the same
on every page, are in a JSON file that the command takes with `--page`.
The example's is `assets/sindarin/caption.page.json`:

| Word | What it is |
| ---- | ---------- |
| `project` | The name of the project the caption belongs to. |
| `project_address` | The address the page links that name to, such as the project's README on GitHub. |
| `heading` | The page's heading: the words of the README's link to the page. |
| `introduction` | A sentence or more, above the player, saying what the caption describes and where it stands. |
| `voice_note` | A sentence or more, beneath the player, on whose voice is heard and what of the written caption it leaves out. |
| `voice` | The name of the voice the reading was made with, such as `cy_GB-bu_tts-medium`. |
| `voice_address` | The address the page links the voice's name to. |
| `voice_credit` | What the voice is, and the recordings it was made from, with their licence: the words that follow the voice's name among the page's sources. |
| `lead` | The words that introduce the caption in its language, up to their colon, as the README's caption has them. |
| `audio` | The name the reading takes beside the page: the name of an MP3 file, with no folder. |

```bash
npm run tlst-listening-page -- --page assets/sindarin/caption.page.json --gloss assets/sindarin/caption.gloss.json --reading assets/sindarin/caption.reading.mp3 --out ../listening-page
```

The command builds the example's page in `listening-page/`, a new folder
beside the repo, and prints the two files it wrote. The page is in
Sindarin, the language the repo's settings name: it takes the language's
name and its tag from the settings, and the gloss's sentences under the
language's key, `sindarin`. `--language` names another language that the
settings define ([The Languages](../architecture.md#the-languages)). It publishes nothing,
since a project's site is built from the project's own repo. The project
takes the page in four steps:

1. It keeps the caption's files in its own repo: the gloss, the record
   of the caption's words, the file of names, the figures of the reading
   and the page file. The page tells its reader that the record of the
   words, which gives the source of each, is kept with the caption's
   other files in the repository the page is published from.
2. It copies the folder's two files into a folder of its repo.
3. A workflow of GitHub Actions in its repo publishes that folder on
   GitHub Pages, whose source the repo's settings name as GitHub Actions.
   The workflow of the banner's repo,
   [`pages.yml`](https://github.com/nottoseethesun/pulsechain-validator-analytics/blob/main/.github/workflows/pages.yml),
   is a model: its first job builds a folder and uploads it, and its
   second publishes what was uploaded. A project that keeps a copied
   folder uploads that folder, with no build step before it.
4. Its README links to the page's address, beneath the caption.

A page is built again, and copied again, when its caption, its reading or
a word of its page file changes: a copy is not changed by hand.

## Tips

These checks and habits caught mistakes while the example's reading was
made, and none of them needs the sound to be heard.

- Read the codes back before listening. `espeak-ng -v cy -q --ipa`
  followed by a word in `[[` `]]` prints the sounds espeak-ng will speak,
  in IPA, and makes no sound; a code the voice does not have prints
  nothing for that sound.
- Check a new voice the same way. Each voice has its own codes: in the
  Welsh one `I` is not the i of "machine", and `y` is no sound at all.
- Check a Piper voice's list of sounds before speaking. Its settings
  file lists every character it takes, and a character that is not in
  the list cannot be spoken.
- Measure a change to the sound. The pitch of each 10 milliseconds,
  before and after, shows whether a change of pitch came out as asked.
- Keep the text that is spoken beside its record. A test,
  `test/sindarin-sounds.test.js`, holds `caption.ipa.txt` to what the
  tool gives for the sentences the reading is made from, and
  `test/caption-example.test.js` holds the record of their words to them. No test makes the reading again, since the tests
  rely on none of the four programs being installed: after a change to
  the sentences, [The Steps](#the-steps) are run again.
- A mutated word is pronounced as it is written: `i chem` has the `ch`
  of "loch", and `'aladh` begins with its vowel.
