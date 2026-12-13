# Sindarin — Translating a Text

Sindarin is one of the languages J. R. R. Tolkien invented for his
stories: the daily speech of the Elves of Middle-earth in *The Lord of the
Rings*. This repo's worked example is the caption of a README banner,
that of [pulsechain-validator-analytics](https://github.com/nottoseethesun/pulsechain-validator-analytics),
another of the owner's repos, which carries it in Sindarin beside the
English, with a spoken reading. This doc gives the method and the rules by
which an English text is put into Sindarin, for the next text that needs
it.

Three texts hold the rest. [`pronouncing.md`](pronouncing.md) says how a
Sindarin text is pronounced and recorded.
[`banner-caption.md`](banner-caption.md) gives what was chosen for the
banner's caption, and why. [The manifest](../../assets/sindarin/MANIFEST.md)
lists the files kept in `assets/sindarin/` and the outside sources, none of
which the repo copies.

---

## Table of Contents

- [What a Translation Can Claim](#what-a-translation-can-claim)
- [The Lexicon](#the-lexicon)
  - [Languages and Marks](#languages-and-marks)
  - [Looking a Word Up](#looking-a-word-up)
- [The Method](#the-method)
- [The Rules of Grammar a Text Needs](#the-rules-of-grammar-a-text-needs)
  - [Consonant Mutations](#consonant-mutations)
  - [Plurals](#plurals)
  - [Verbs](#verbs)
  - [Of, His and Is](#of-his-and-is)
- [Tips](#tips)

---

## What a Translation Can Claim

Tolkien left Sindarin unfinished: lists of words, a few poems and
sentences, and notes on its grammar that he revised for decades. A text
written in it today is neo-Sindarin: Tolkien's words, with words that
later writers adapted from his earlier drafts or coined from his roots, in
a grammar that is partly deduced. Such a text cannot be shown to be what
Tolkien would have written. It can show its work: which words are his,
which are adapted or coined, and which rule each form follows. A
translation made by this method keeps that record
([The Method](#the-method), step 6), and says, where it is shown, that
some of its words were made after Tolkien, as the banner's caption does:
"built from the words Tolkien left and a few made after his".

Sindarin has no word for much of what a modern text says. The banner's
caption speaks of digital data, hexagons and charts; Sindarin has letters,
light and points. So the English is first cut down to statements the
vocabulary can carry, and the Sindarin is an adaptation of the English,
not a word-for-word copy.

## The Lexicon

A translation needs a dictionary that says where each word comes from,
since a word Tolkien used in 1960 and one a later writer coined in 2024
look alike on the page. Eldamo, the Elvish Data Model, is that dictionary:
Paul Strack's lexicon of Tolkien's languages, an outside work published
at `eldamo.org`, which gives each word with its meaning, its mark for how
far it is attested, and the page of each source that has it. Eldamo
publishes all of it as one file, `eldamo-data.xml`. The repo keeps no
copy of it: a command fetches the version this work used
([Looking a Word Up](#looking-a-word-up)), and
[the manifest](../../assets/sindarin/MANIFEST.md#the-lexicon) gives its
address and its licence.

### Languages and Marks

Eldamo files each word under the stage of the language it comes from, and
marks how far it is attested. A translation reads both before it takes a
word. The stages that matter for Sindarin, with their codes in the data
file:

| Code | Stage | What it holds |
| ---- | ----- | ------------- |
| `s` | Sindarin | The language as Tolkien wrote it from about 1950 on, the stage of *The Lord of the Rings*. |
| `n` | Noldorin | The same language in its form of the 1930s and 1940s, under its earlier name; *The Etymologies*, a word-list of those years, is its main source. |
| `ns` | Neo-Sindarin | Words adapted or coined since Tolkien, for use in new texts. |

The marks, as Eldamo's page on its notation defines them, in the form the
data file writes them:

| Mark | Meaning |
| ---- | ------- |
| none | The word is in Tolkien's writing, as given. |
| `#` | Derived from attested words by a rule of grammar, or found only as part of a compound. |
| `*` | Reconstructed by comparison with other words. |
| `^` | Reformulated from an early version of the language to fit its later structure. |
| `?` | Speculative, though deduced from the sources. |
| `‽` | Tolkien himself wrote a question mark beside it. |
| `!` | A neologism: made by an author other than Tolkien. |
| `†` | Archaic or poetic. |
| `-` | Deleted by Tolkien from the text it stood in. |
| `\|` | In a passage Tolkien deleted, though the word itself was not rejected. |

Beside the marks, Eldamo flags a word it recommends against with a warning
sign and names the word to use in its place. That is Eldamo's advice for
new texts, not a fact about Tolkien's usage: a Noldorin word of Tolkien's
own may carry the flag while its recommended replacement is a neologism.

The data file also writes two marks together, as `-?`, and a mark `**`,
which Eldamo's page on its notation does not define.

### Looking a Word Up

Finding the Sindarin for an English word means searching the meanings of
all three stages at once, and seeing each hit's stage and mark.
`npm run eldamo-lookup`, this repo's command line for a writer who has
fetched Eldamo's data file, does that. It works in Sindarin unless
`--language` names another language that the repo's settings define
([The Languages](../architecture.md#the-languages)), as they define Quenya
([The Lexicon's Quenya](quenya.md#the-lexicons-quenya)). It lists the Sindarin,
Noldorin and neo-Sindarin entries whose English gloss has a term, or
whose Elvish form is a term, each on a line, Sindarin first, with its
stage, its mark,
the word Eldamo recommends instead after `⚠`, and the mutated and plural
forms the sources attest. It also prints Eldamo's articles on Sindarin
grammar, which the same file holds, and counts the entries under each
mark. [The command list](../project-commands.md#the-tools) gives its options.

The data file is fetched first, once in a copy of the repo.
`npm run fetch-outside-sources`, this repo's command for the outside
sources its tools read, puts it in `outside-sources/` at the repo's top
folder, where the lookup reads it, and checks that it is the version this
repo pins ([The Outside Sources](../architecture.md#the-outside-sources)).
Git ignores that folder, so no commit holds the file.

```bash
npm run fetch-outside-sources
npm run eldamo-lookup -- gloss moon waterfall
npm run eldamo-lookup -- word talan --notes
npm run eldamo-lookup -- word Imladris --names
npm run eldamo-lookup -- grammar "soft mutation"
```

The first command fetches the data file, with the voice that the reading
tool of [`pronouncing.md`](pronouncing.md) speaks with. The second lists
the words that mean moon, then those that mean waterfall. The third shows
the entries of `talan`, one for each stage that has the word, with their
sources and Eldamo's notes. The fourth shows the entry of a name: a
listing leaves names and phrases out unless `--names` is given. The
fifth prints one grammar article.

A term is matched as text, never as a pattern. A gloss must have it as a
whole word, in any letter case, and an Elvish form must be it, with or
without the number that tells entries of one spelling apart and a verb
stem's hyphen; with `--part`, a term that is part of a word is taken too.
A listing stops after 30 entries and says how many more there are.

## The Method

The order of the steps matters: each one narrows what the next must
decide, and the record of step 6 is filled as the others are done.

1. **Choose the language by the speaker.** Tolkien's Elves have two
   languages. Sindarin is the daily speech of the Elves of Middle-earth,
   Quenya a language of lore and ceremony there.
   [`banner-caption.md`](banner-caption.md#why-sindarin) gives the choice
   for Elrond, the Elf-lord the banner shows.
2. **Cut the English down.** Write each sentence as plain statements:
   who is where, what is on what, what does what. Replace each modern
   notion with what it is made of, as "letters of light" for digital
   data.
3. **Look up every word**, in all three stages
   ([Looking a Word Up](#looking-a-word-up)). Take a word in this order:
   one Tolkien wrote in Sindarin; one he wrote in Noldorin, in the form
   Eldamo gives it for neo-Sindarin where the two differ; a phrase built
   from such words; a neologism Eldamo lists; and only then a new
   coinage, made on a model of Tolkien's own.
4. **Build each phrase with the rules**
   ([below](#the-rules-of-grammar-a-text-needs)), and choose the
   construction with the fewest open questions: a noun in place of a
   pronoun, a sentence without a verb in place of a verb whose form is in
   doubt.
5. **Have someone else check it**: a reader who checks every word and
   mutation against the lexicon and its grammar articles, without the
   translator's reasons.
6. **Keep the record.** For every word of the text: its dictionary form,
   its stage and mark, the mutation or plural it shows and what causes
   it, and a source. `assets/sindarin/caption.words.json` is the record
   for the banner's caption.

## The Rules of Grammar a Text Needs

A short descriptive text needs only a few rules: how a word's first
consonant changes after another word, how plurals are made, the present
tense of a verb, and how "of", "his" and "is" are said. They are given
here as Eldamo's grammar articles give them, in the version the manifest
names; where Tolkien's notes leave a rule open, the article says so, and
[Tips](#tips) says how to write around it.

### Consonant Mutations

In Sindarin the first consonant of a word changes with the word before
it, or with the word's part in the sentence. A reader finds a word in the
dictionary only by undoing the change, and a writer must make it, so this
is the rule a text is most often wrong in. Three mutations cover most
texts:

| First consonant | Soft mutation | Nasal mutation | Mixed mutation |
| --------------- | ------------- | -------------- | -------------- |
| `p`, `t`, `c` | `b`, `d`, `g` | `ph`, `th`, `ch` | `b`, `d`, `g` |
| `b`, `d`, `g` | `v`, `dh`, lost (written `'`) | `m`, `n`, `ng` | unchanged |
| `m` | `v` | unchanged | unchanged |
| `s` | `h` | unchanged | `h` |
| `h` | `ch` | `ch` | `ch` |

A few words that begin with `b`, `d` or `g` once began with `mb`, `nd` or
`ng`, and mutate differently; Eldamo marks them in their entries, and the
lookup shows the mark after the word, as `[nd-]`. A vowel, and `f`, `th`,
`l`, `r` and `n`, do not change.

What causes each:

- **Soft mutation**: the article `i` before a singular noun (`i goll`,
  the cloak, from `coll`); a preposition that ends in a vowel, which
  Eldamo's articles state of `na` (to) and `mi` (in) and give as the
  general rule, so that `nu` (under) and `trî` (through) are taken to
  follow it; an adjective
  after its noun (`finnel vorn`, dark hair, from `morn`), though of a
  list of adjectives only the first is mutated; a possessive
  after its noun (`dîn`, his, from `tîn`); a noun that is the direct
  object of the verb before it; and, by a rule Eldamo took up in 2026, a
  verb that directly follows its subject.
- **Nasal mutation**: the article `i`, for `in`, before a plural noun
  (`i chem`, the hands, from `cem`); `na` or `nan` in the sense "of" or
  "with"; `an` (to, for).
- **Mixed mutation**: `en`, "of the", before a singular noun, and `erin`,
  "on the" (`erin dolothen`, on the eighth, from `tolothen`).

The word `i` is also "who" or "that", and Tolkien's examples of it after
a plural noun differ. A name in *The Silmarillion*, `Dor Firn-i-Guinar`,
the land of the dead that live, has soft mutation of the verb `cuinar`;
his letter of 1972 writes the name `Dor Gyrth i Chuinar`, with nasal
mutation, as after the plural article.

A preposition is itself mutated, as a rule, when its phrase follows the
noun or verb it belongs to: `mi`, in, appears as `vi`. One that opens a
sentence or a clause is not. Eldamo gives this as what typically happens,
and Tolkien's own line `bo Ceven sui vi Menel`, on Earth as in Heaven,
has `sui`, as, unmutated between the mutated `bo` and `vi`.

### Plurals

Sindarin makes a plural by changing the word's vowels, as English does in
man and men. In the last syllable, `a` becomes `ai` before a single
consonant and `e` before two, `e` becomes `i`, `o` becomes `y`; in an
earlier syllable, `a` and `o` become `e`. So `barad`, tower, gives
`beraid`; `certh`, rune, gives `cirth`; `lanthir`, waterfall, gives
`lenthir`. A long `ê` becomes `î` as `e` becomes `i`: `têw`, letter,
gives `tîw`. A word whose vowels are all `i` or `y`, or one of the
diphthongs `ae`, `ai`, `ei`, `oe` and `ui`, is the same in the plural
(`lîr`, line or lines); the diphthong `au` becomes `oe`. Some plurals
must be looked up: `cam`, hand, gives `cem`.

An adjective follows its noun and takes the plural with it: `Pinnath
Gelin`, green ridges, from `calen`. So does an adjective said of a plural
noun with "are" left out, and so does a participle in `-nnen`. The
participle in `-ol` does not change.

### Verbs

A text in the present tense needs one form of each verb, the one for "he",
"she", "it" or a noun as subject. A verb whose stem ends in `a`, such as
`siria-`, to flow, uses the stem as it stands: `siria`, flows. A verb
whose stem ends in a consonant lengthens its vowel when it has one
syllable: `tir-`, to watch, gives `tîr`. With a plural subject a verb in
`a` adds `r` (`siriar`, they flow), and a verb in a consonant adds `ir`
(`cenir`, they see, from `cen-`), with an `a` or `o` in its stem changed
to `e` (`nerir`, they run, from `nor-`). A plural verb with no subject
named says what people do: `cenir`, people see, serves for "are seen".

The form in `-ol` is the participle "doing": `siriol`, flowing. The form
in `-nnen` is the participle "done": `orthannen`, raised, from `ortha-`.
Only a verb that takes an object has one. The form in `-d` is the noun of
the action: `teithad`, a drawing or writing, from `teitha-`.

### Of, His and Is

These three small words are said without a word of their own, or with one
placed after the noun, and each has a trap.

- **Of.** Two nouns side by side say it, the owner second: `teithad
  Thrór`, Thrór's drawing. The second noun is not mutated. "Of the",
  before a plural, is `in`: `beraid in
  Edhil`, towers of the Elves. `na`, or `nan` before a vowel, says "of"
  in the sense of what a thing is made of or marked with.
- **His.** The possessive follows its noun, and any adjective, in its
  soft-mutated form: `finnel vorn dîn`, his dark hair. When the owner is
  the subject of the sentence, the word is `în`, his own.
- **Is.** Sindarin leaves it out. `Ithil pant` is "the Moon is full": an
  adjective that is said of the noun in this way is not mutated, which is
  what tells it from `Ithil bant`, "a full Moon". An adjective whose
  first consonant does not change, as the `l` of `luin`, blue, shows no
  difference: `i goll luin` is "the cloak is blue" or "the blue cloak".
  Put first, it can only be what is said of the noun: `luin i goll`.

## Tips

Each tip names a way to keep a text clear of a question the sources leave
open, or a mistake that a check of the banner's caption found.
[`banner-caption.md`](banner-caption.md#where-the-sindarin-departs-from-the-english)
shows each one at work in the caption.

- Let the article carry the mutation. What mutation follows many
  prepositions is not recorded; what follows `i` is. So a noun after a
  preposition is written with its article where the sense allows.
- Name the person again in place of "him": the pronoun for "him" is
  reconstructed.
- Put the verb before its subject where the rule of 2026 would mutate
  it.
- For "and", choose one form and keep to it. `ar` takes no mutation in
  the King's Letter, a letter in Sindarin that Tolkien wrote about 1950.
  Eldamo recommends the later `a`, which is `ah` before a vowel, and
  which it reads as changing `p`, `t`, `c` to `ph`, `th`, `ch`, `h` to
  `ch`, and `l`, `r` to `lh`, `rh`.
- Take phrases Tolkien wrote. A phrase of his gives a word together
  with its mutation, as `erin dolothen Ethuil`, on the eighth day of
  Spring, does for `erin`.
- Coin on his models, and on the neologisms already made on them: a new
  word that joins a series a reader knows is read at sight.
- Read the notes of a verb before making its participle in `-nnen`:
  Tolkien's notes say of some verbs that they take no object.
- Count before writing an adjective. One that describes a plural noun
  must be plural, and the plural of a compound is not settled; where
  the sense allows, let it describe a singular noun.
- Check each look-alike before using a word: `coll` is a cloak and also
  the colour red, and `im` is "I" and also "between".
- Write the lost `g` as an apostrophe (`'aladh`, from `galadh`), so that
  a reader can find the word.
- Do not take a word for its English gloss alone: the entry's notes say
  which sense Tolkien gave it.
