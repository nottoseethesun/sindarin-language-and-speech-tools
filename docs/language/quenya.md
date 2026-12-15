# Quenya — Its Sounds, Its Voice and the Worked Example

What the repo does for Quenya, the High-elven language of J. R. R.
Tolkien's in which his Elves kept their lore: where its words are looked
up, the rules by which its spelling is sounded, the voice that reads it,
and what was chosen for the worked example, the caption of this repo's
own README banner. The method of putting a text into one of Tolkien's
languages is in [`translating.md`](translating.md), written for Sindarin,
and the steps of a reading are in [`pronouncing.md`](pronouncing.md):
this doc gives what is Quenya's own.

---

## Table of Contents

- [The Lexicon's Quenya](#the-lexicons-quenya)
- [The Sounds](#the-sounds)
  - [Consonants](#consonants)
  - [Vowels and Diphthongs](#vowels-and-diphthongs)
  - [Stress](#stress)
  - [What the Rules Decide](#what-the-rules-decide)
- [The Voice](#the-voice)
- [The Worked Example](#the-worked-example)
  - [Names](#names)
  - [What Was Chosen](#what-was-chosen)
  - [The Grammar It Uses](#the-grammar-it-uses)
- [The Steps](#the-steps)

---

## The Lexicon's Quenya

A Quenya text starts, as a Sindarin one does, from Eldamo, the lexicon
that says where each word comes from ([The Lexicon](translating.md#the-lexicon)).
The repo's settings define Quenya by three of the stages Eldamo files its
words under ([The Languages](../architecture.md#the-languages)), and the
lookup reads them when it is told `--language quenya`:

| Code | Stage | What it holds |
| ---- | ----- | ------------- |
| `q` | Quenya | The language as Tolkien wrote it from about 1950 on, the stage of *The Lord of the Rings*. |
| `mq` | Middle Quenya | The same language in its form of the 1930s and 1940s; *The Etymologies*, a word-list of those years, is its main source. |
| `nq` | Neo-Quenya | Words adapted or coined since Tolkien, for use in new texts. |

The marks are those of [Languages and Marks](translating.md#languages-and-marks).
Eldamo writes a Middle Quenya word as its source spells it, with `k` and
`q` where Tolkien's later spelling has `c` and `qu`: a text writes
`cato`, afterwards, for the lexicon's `kato`.

```bash
npm run tlst-eldamo-lookup -- --language quenya gloss moon
```

The command lists the Quenya, Middle Quenya and neo-Quenya words that
mean moon, Quenya's first.

## The Sounds

Tolkien's Roman spelling of Quenya gives each letter, or pair of letters,
one sound, and *The Lord of the Rings*, Appendix E, "Writing and
Spelling", says what each is. `lib/quenya-sounds.js` holds those rules,
and the sounds tool applies them: `npm run tlst-text-sounds -- text.txt
--language quenya` prints a Quenya text in the International Phonetic
Alphabet (IPA), the alphabet in which each symbol stands for one speech
sound ([The Tool](pronouncing.md#the-tool)). The rules also write each
word as phoneme codes, the names by which espeak-ng, a speech
synthesizer, calls single sounds: those of its Finnish voice, `fi`, since
the voice that reads Quenya is a Finnish one ([The Voice](#the-voice)).

### Consonants

| Quenya | Sound, in IPA | Codes |
| ------ | ------------- | ----- |
| `p`, `b`, `t`, `d`, `f`, `v`, `s`, `h`, `m`, `n`, `l`, `r` | as written | as written |
| `c`, `k` | `k` | `k` |
| `g`, which stands only after `n` | `ɡ` | `g` |
| `y` | `j`, the first sound of "yes" | `j` |
| `w` | `w` | `v` |
| `qu` | `kw` | `kv` |
| `x` | `ks` | `ks` |
| `ty`, `ny`, `ly`, `ry` | the consonant, then `j` | the consonant's code, then `j` |
| `hy` | `ç`, the first sound of "huge" | `hj` |
| `hw` | `ʍ`, a `w` without voice | `hv` |
| `h` before `t` | `x`, the last sound of "loch" | `h` |
| `þ`, `th` | `s` | `s` |
| `ng` at a word's start, `ñ` | `n` | `n` |
| `ng` elsewhere | `ŋɡ` | `Ng` |
| `nc`, `nk`, and the `n` of `nqu` | `ŋ`, then the next sound | `N`, then the next code |
| a doubled consonant | the consonant, held | `p:`, `t:` and `k:`; any other consonant's code twice |

### Vowels and Diphthongs

| Quenya | Sound, in IPA | Codes |
| ------ | ------------- | ----- |
| `a`, `e`, `o`, `u` | `a`, `ɛ`, `ɔ`, `u` | `a`, `e`, `o`, `u` |
| `i` | `i` | `i` in the syllable with the word's main stress, `I` in any other |
| `á`, `é`, `í`, `ó`, `ú` | `aː`, `eː`, `iː`, `oː`, `uː` | `a:`, `e:`, `i:`, `o:`, `u:` |
| `ai`, `oi`, `ui`, `au`, `eu`, `iu` | one syllable each | the two letters |
| `ë`, `ä`, `ö` | the plain vowel | the plain vowel's code |

The diaeresis marks only that a vowel is sounded on its own: the `ë` of
`lambë` is not silent, as an English reader would take a last `e` to be,
and the `ë` and `a` of `Eressëa` are two syllables. Any two vowels but
the six diphthongs are two syllables, and their codes take a `|` between
them, or espeak-ng may join them.

### Stress

Quenya's stress follows the rule Sindarin's does ([Stress](pronouncing.md#stress)):
a word of two syllables is stressed on the first, and a longer word on
the second from the end when that syllable is heavy, with a long vowel, a
diphthong, or two consonants after its vowel, and else on the third.
`Eldar` is stressed on its first syllable, `Elessar` on its second, and
`Valinor` on its first. Nine short words lean on the word after them and
take no stress: `i`, `ar`, `mi`, `nu`, `ve`, `an`, `na`, `or` and `et`.

### What the Rules Decide

Five things the rules settle where Appendix E, or the voice, leaves a
choice:

- A consonant with `y` or `w` after it counts as two consonants, so the
  syllable before `ty`, `ny`, `ly`, `ry` or `qu` is heavy: `Calacirya` is
  stressed on `ci`, and `ómaryo` on `ma`.
- `þ` is given the sound of `s`, the pronunciation of the Noldor, whose
  Quenya is the Quenya of *The Lord of the Rings*, and `ng` at a word's
  start that of `n`, as Appendix E gives it for the Third Age.
- The Finnish voice has no `w`, and none of the sounds of `hy` and `hw`.
  The codes give it the nearest it has: `v`, and `h` with `j` or `v`
  after it. It says the `h` of `ht` as Finnish says its own before `t`.
- Finnish has a short `i` of its own in a syllable without stress, which
  the codes write `I`, as espeak-ng writes Finnish.
- A word with a letter the rules do not cover, such as `z`, stops the
  run, with exit code 1 and the word named. A name spelt by another
  language's rules is given its sounds in a file of exceptions
  (`--exceptions`).

## The Voice

A reading is made by a neural voice, a model trained on recordings of a
person ([The Reading](pronouncing.md#the-reading)). Sindarin is read by
a voice of Welsh speakers, since Tolkien modelled its sounds on Welsh.
For Quenya he drew on three languages: he wrote that it was composed on a
Latin basis, with Finnish and Greek as its two other main ingredients
(*The Letters of J. R. R. Tolkien*, no. 144). The reading takes a Finnish
voice, the Piper voice `fi_FI-harri-medium`, a model of one Finnish
speaker, whose language has what Quenya's sounds ask for: its five vowels
short and long, held consonants, and all six of its diphthongs.
[The manifest](../../assets/quenya/MANIFEST.md#the-voice) gives the voice's
rights and its address, and `npm run tlst-install` fetches it.

Three things follow from the voice:

- Finnish stresses the first syllable of every word, and Quenya often
  another. The reading marks Quenya's stress for the voice, which was
  trained on none placed so; how far it follows the mark is heard, not
  measured.
- The voice has one speaker, so the reading's figures name none
  (`speaker` is `null`).
- The figures raise no pitch (`rise` is 0). The rise of the first
  example's reading was chosen by ear for its speaker.

## The Worked Example

The repo's README opens with a picture of Pengolodh, the Elves' scholar
of languages, answering Ælfwine the mariner, and its caption is given in
English and in Quenya. The Quenya's files are in `assets/quenya/`, and
[its manifest](../../assets/quenya/MANIFEST.md) says what each holds.

No reader who knows Quenya has checked the text. Every word is in the
record, most with a source, and each ending follows a form Eldamo
attests, but a turn of phrase may be at fault.

### Names

- Pengolodh is given his Quenya name, Quendingoldo, which Eldamo lists:
  Pengolodh is its Sindarin form. The first sentence gives the Sindarin
  form after it, in brackets.
- Gondolin is Ondolindë, and "of Gondolin" its ablative, Ondolindello,
  from Gondolin, a form Tolkien wrote.
- Ælfwine is kept as Tolkien writes it. The name is Old English for
  Elf-friend, whose Quenya, Elendil, is the name of the lord of Númenor,
  so the caption does not use it.
- The text's title, "Dangweth Pengoloð", is Sindarin. The caption gives
  it in Quenya, "Hanquenta Quendingoldo", Quendingoldo's Answer, with the
  title as Tolkien wrote it after it in brackets, and gives the book's
  title the same way, "Lier Endórëo", Peoples of Middle-earth.

What stands in round brackets is kept as it is written elsewhere: a name,
a title, a reference. A reading leaves it out
([What Is Not Spoken](pronouncing.md#what-is-not-spoken)).

### What Was Chosen

The Quenya says what the English says, in nine sentences for its seven,
and plainer where Quenya has no attested word. `caption.gloss.json` gives
each sentence's literal reading. The differences a reader would notice:

| The English | The Quenya, read back | Why |
| ----------- | --------------------- | --- |
| "robes … traced with silver" | robes adorned with silver | `netya-`, to trim or adorn, is the attested verb. |
| "the chair facing him" | who sits opposite | The clause needs one neologism, `anqua`, opposite, in place of two. |
| "the carved arches" | the adorned arches | Eldamo's Quenya has no word glossed as carving or engraving. |
| "frame the sea" | encircle the sea | `pel-`, to go round. |
| "scholar of languages" | loremaster of languages | `ingolmo` is the word for one of great knowledge. |
| "present him as the author of" | say that he wrote | It needs no word for an author. |
| "Tolkien's Anglo-Saxon seafarer" | the mariner | Eldamo's Quenya has no word for the Anglo-Saxons or the English, and "the Mariner" is the name's own epithet. |
| "over the generations" | through the long years | `yén`, the Elvish long year, is attested; Eldamo's word for a generation is a neologism. |
| "change is part of everything in Arda" | everything in Arda changes | The verb says it without a word for a part. |
| "reshape their speech on purpose" | will to change their language | `indu-` means to will, to do on purpose. |
| "enjoy it as a craft" | love this craft | `mel-`, to love. |
| "works Tolkien's own ideas about language into his world" | Tolkien's thoughts about languages come into Middle-earth | |
| "hands his theory of language to his most learned character" | his learned loremaster speaks Tolkien's lore | `ingolë`, lore, science, philosophy. |

Eight of the caption's words are neologisms, made by writers after
Tolkien, which Eldamo marks `!`: the words for a library, a scroll, a
shelf, a map, a traveller, purple, opposite and to answer. The record
marks each.

### The Grammar It Uses

Quenya marks a noun's part in its sentence by an ending, where Sindarin
changes a word's first consonant. The caption uses these, each of which
the record names on the word that carries it:

- the plural, in `-r` after a vowel and `-i` for a noun in `-ë`: `aldar`,
  trees; `lambi`, languages;
- the genitive, in `-o` and, in the plural, `-on`: `Endórëo`, of
  Middle-earth; `quettaron`, of words;
- the possessive, in `-va`: `lendamova`, a traveller's;
- the dative, in `-n`: `Ælfwinen`, to Ælfwine;
- the locative, in `-ssë`: `paluhtassë`, on the table; the ablative, in
  `-llo`: `Ondolindello`, from Gondolin; and the instrumental, in `-nen`:
  `telpenen`, with silver;
- the endings for an owner: `-rya`, his, and `-nta`, their: `márya`, his
  hand; `lambenta`, their language;
- an adjective before its noun, in the plural with it: `luini vaimar`,
  blue robes;
- the verb's aorist, which says what is so: `caita`, lies; `quetir`, they
  say; its present, `hára`, is sitting; its past, `ahyaner`, they
  changed; and `-s` for he: `maris`, he dwells.

## The Steps

The example's reading and its page are made by these commands, from the
repo's top folder:

```bash
npm run tlst-install
npm run tlst-spoken-reading -- --language quenya --figures assets/quenya/caption.reading.json --gloss assets/quenya/caption.gloss.json --exceptions assets/quenya/caption.names.json --out assets/quenya/caption.reading.mp3
npm run tlst-listening-page -- --language quenya --page assets/quenya/caption.page.json --gloss assets/quenya/caption.gloss.json --reading assets/quenya/caption.reading.mp3 --out _site
```

The first fetches the Finnish voice, unless it is already there. The
second makes the reading, by the steps of
[The Steps](pronouncing.md#the-steps), with Quenya's rules and its voice
in place of Sindarin's, and it needs espeak-ng and ffmpeg installed. The
voice does not speak a sentence the same way twice, so each run is a new
take. The third builds the listening page in `_site/`, a folder git
ignores, for a look at it in a browser
([A Page That Plays the Reading](pronouncing.md#a-page-that-plays-the-reading)).

The repo's site on GitHub Pages is that page. The workflow `pages.yml`
builds it by the third command on each push to `main` and publishes it
([CI and Branch Protection](../engineering.md#ci-and-branch-protection)),
and the README's link beneath the caption opens it.
