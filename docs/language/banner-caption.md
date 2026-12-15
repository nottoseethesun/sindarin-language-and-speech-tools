# Sindarin — The Banner's Caption

This repo's worked example is a caption: that of the banner at the top of
the README of [pulsechain-validator-analytics](https://github.com/nottoseethesun/pulsechain-validator-analytics),
another of the owner's repos. The banner shows Elrond, the Elf-lord of
J. R. R. Tolkien's stories, with a stream of data passing through his
hands. Its
caption is given twice, in English and in Sindarin, the Elvish language of
Tolkien's that Elrond's house speaks, and a link beneath it opens a page
that plays a spoken reading of the Sindarin. This doc says why the language is Sindarin, where
the Sindarin says something other than the English, whose words it is
made of, and what in it remains open to doubt.

The caption's own files are in `assets/sindarin/`, which
[the manifest](../../assets/sindarin/MANIFEST.md) lists.
[`translating.md`](translating.md) gives the method and the rules of
grammar the Sindarin was made by, and [`pronouncing.md`](pronouncing.md)
the rules and steps the reading was made by.

---

## Table of Contents

- [Why Sindarin](#why-sindarin)
- [Where the Sindarin Departs From the English](#where-the-sindarin-departs-from-the-english)
- [Whose Words They Are](#whose-words-they-are)
- [What Remains Open](#what-remains-open)
- [Tolkien's Own Moon-Letters](#tolkiens-own-moon-letters)
- [The Reading](#the-reading)

---

## Why Sindarin

Tolkien gave his Elves two languages, and a caption in "Elvish" must
choose one by who is speaking. Quenya is the language the Noldor, one of
the Elvish peoples, brought to Middle-earth; Sindarin is that of the
Sindar, the Grey-elves, who never left it. Elrond comes of both peoples.
*The Lord of the Rings*, Appendix A, gives his descent: his father
Eärendil was the son of Tuor, a Man, and Idril, daughter of Turgon, king
of Gondolin, a city of the Noldor; his mother Elwing was the
granddaughter of Lúthien, daughter of Thingol, king of the Sindar. For
that descent he is called Half-elven.

His descent does not settle the language; his time does. Appendix F
says that the Noldor who returned to Middle-earth took Sindarin for their
daily speech, that it is the language of the Elves and Elf-lords of the
story, and that Quenya was kept for ceremony and for lore and song. So
the daily speech of Elrond's house is Sindarin, and his own name and the
house's, Imladris, which the English tale calls Rivendell, are Sindarin
words. The README's caption and its link name the language that way:
"Sindarin, the language of Elrond's house".

## Where the Sindarin Departs From the English

The Sindarin is an adaptation of the English caption, since Sindarin has
no word for much of it ([What a Translation Can
Claim](translating.md#what-a-translation-can-claim)). Its six sentences,
each with a literal reading in English, are in
[`caption.gloss.json`](../../assets/sindarin/caption.gloss.json). The
table gives each place where a reader of both would find a difference,
and the reason.

The reasons name two things that
[`translating.md`](translating.md#the-lexicon) introduces in full.
Eldamo is the lexicon of Tolkien's languages from which each word was
taken; a neologism, in it, is a word made by a writer after Tolkien.
Noldorin is the name Tolkien gave this same language in the 1930s and
1940s, before he called it Sindarin; it is not the language of the
Noldor, which is Quenya.

| The English says | The Sindarin says | Why |
| ---------------- | ----------------- | --- |
| Elrond stands on a balcony | Elrond is on the stone `talan` | Tolkien's Sindarin has no recorded verb for standing, and Sindarin leaves "is" out. `talan` is the platform the Elves of Lórien build in trees; no word for a balcony is recorded. "On" is `bo`, the one form in which Tolkien wrote the word Eldamo recommends for "on top of". |
| violet blossom; purples | `caralluin`, red-blue | No word for violet or purple is recorded but this compound, which Tolkien wrote and deleted. |
| magentas; magenta | `caran`, red | No word is recorded. |
| cyan | `elu`, pale blue | The nearest colour that has a word. |
| a silver circlet rests on | `rî gelebrin`, a garland like silver, is on | `rî` is a garland or wreath, and in Noldorin a crown. "Rests" is left out, as "is" is. |
| he wears flowing robes in deep blues | blue is his flowing cloak | The only verb for wearing is a neologism; `coll` is a cloak or mantle. The colours come first, which marks them as what is said of the cloak ([Of, His and Is](translating.md#of-his-and-is)). "Deep" is left out. |
| he holds his hands open as a stream flows through them | through his hands flows ever a river | One statement in place of two. `cam`, the word for the hands, is the hand cupped to hold. Tolkien's verb for opening, `edra-`, takes no object by his own note, so it gives no "opened"; Eldamo names `panna-` for opening a thing. |
| luminous digital data | `tîw calad`, letters of light | The modern notion is said by what it is made of. |
| symbols in cyan, blue, purple, and magenta | letters of pale-blue, blue, red-blue and red light | The colours describe the light, which is singular: describing the lines and letters they would need plural forms, and the plural of a compound such as `caralluin` is not settled. Of a list of adjectives only the first is mutated ([Consonant Mutations](translating.md#consonant-mutations)): `elu` begins with a vowel, and `caralluin` and `caran` keep their `c`. |
| glowing lines, hexagons, charts, and symbols | lines, six-points and letters | `enethil`, six-point, was made for the caption. "Glowing" and "charts" are left out. |
| a bright full moon | a full Moon | "Bright" is left out. |
| ornate Elven architecture visible behind him | behind Elrond, fair towers of the Elves | No word for architecture is recorded: `barad` is a tower, and `bain` fair or beautiful. The name is said again in place of "him", whose pronoun is reconstructed. "Visible" is left out. |
| the picture recalls a scene in J. R. R. Tolkien's *The Hobbit*, chapter 3 | the picture is like the third tale in Tolkien's "The Halfling" | The verb for recalling is a neologism, and no word for a chapter is recorded. `em`, the picture, is a neologism too. `Perian`, halfling, is the Sindarin word for a hobbit. The initials and "a scene in" are left out. |
| midsummer's eve | the evening of the middle of summer | Three words Tolkien wrote, side by side. |
| Thrór's Map | `teithad Thrór`, Thrór's drawing | No word for a map is recorded. |
| reads the moon-letters on it | reads the letters of the Moon | `henna`, reads, is a neologism. "On it" is left out. |
| runes that show | runes that people see | `cenir`, they see, with no subject named, says "are seen". Tolkien's Noldorin verb for appearing means "seem". |
| in the picture | `sí`, here | The word for the place where the speaker is; "in the picture" would need the neologism for a picture again. |
| PulseChain's data | PulseChain's letters | The word is `tîw` again, as for the moon-letters and for the data in the stream. |

## Whose Words They Are

A reader who knows Sindarin asks first which of the words are Tolkien's.
[`caption.words.json`](../../assets/sindarin/caption.words.json) records
each of the 76 forms in the sentences with its dictionary form, the mark
Eldamo gives it ([Languages and
Marks](translating.md#languages-and-marks)) and a source. The 76 forms
come from 67 different words:

| Words | Where they come from |
| ----- | -------------------- |
| 44 | Sindarin as Tolkien wrote it. |
| 9 | Sindarin that Eldamo derives from an attested form by a rule of grammar, as `tîn`, his, from the mutated `dîn`, or takes from a compound, as `coll`, cloak, from the name Thingol. |
| 5 | Noldorin: `gondren`, `siria-`, `trî`, `adel` and `post`. |
| 2 | Noldorin words in the form Eldamo gives them for neo-Sindarin: `elu` and `cúron`. |
| 1 | A word Tolkien wrote and deleted: `caralluin`. |
| 3 | Words made after Tolkien: `em` and `henna-`, which Eldamo lists as neologisms, and `enethil`, made for this caption. |
| 3 | Names from outside the lexicon: Tolkien, Thrór and PulseChain. |

`enethil` is in no lexicon. It joins `eneg`, six, and `till`, a point, on
the pattern of Tolkien's Noldorin `nelthil`, triangle, from "three" and
"point", and of `canthil`, square, a neologism Eldamo lists. `eneg` is
shortened in it as in `enephaen`, sixty, the form Eldamo prefers of
another neologism. `enegdil`, with the soft mutation that Tolkien's
`ithildin` shows, would be made as soundly.

## What Remains Open

The sources leave some of the text's points undecided. The ones found
are recorded here so that a later reader, or a later version of Eldamo,
can settle them.

- `ir`, when. Eldamo gives its meaning with a question mark. It is
  Tolkien's, from the first line of a song of Lúthien's, `ir Ithil`.
- `ero`, only. Its meaning is deduced: the sentence Tolkien wrote it in
  has no translation of his.
- `ar`, and. The text keeps to this form; [Tips](translating.md#tips)
  gives the other, and what follows each.
- `i chenir`, that people see. After a plural noun the text gives "that"
  the nasal mutation of Tolkien's letter of 1972; his earlier form of
  the same name would give `i genir`
  ([Consonant Mutations](translating.md#consonant-mutations)).
- `adel hain`, behind them. The mutation `adel` causes is not recorded;
  `hain` is written as Tolkien wrote it in the inscription on the gate of
  Moria, in *The Lord of the Rings*.
- `bo`, on. Tolkien wrote it once, and what mutation follows it is not
  recorded; the text puts the article after it.
- `nu 'aladh`, under a tree. No changed consonant is recorded after
  `nu`; the text gives the tree the soft mutation of a preposition that
  ends in a vowel.
- `teithad Thrór`, Thrór's drawing. The noun names the act of drawing as
  well as the thing drawn.
- Which prepositions are mutated within a sentence
  ([Consonant Mutations](translating.md#consonant-mutations)). The text
  mutates `mi`, in, to `vi`, and writes `bo` as Tolkien did. It leaves
  `sui`, as, unmutated, as his line has it. `mi` in `mi Imladris` and
  `trî`, through, open a clause or a sentence, where none is mutated.
- Whether a verb that directly follows its subject is mutated, the rule
  Eldamo took up in 2026. No verb of the text would show it: `ortha`
  begins with a vowel, `siria` and `síla` come before their subjects,
  `henna` follows `ar`, and `chenir` follows "that".

## Tolkien's Own Moon-Letters

The scene the picture recalls is the reading of the moon-letters on
Thrór's Map, and Tolkien began an Elvish text of those letters himself.
Eldamo records a Noldorin phrase of his, `har na ond i mid`, "stand by
the grey stone", from the back of one version of the map; its reference
is `AotH/056`, a page of the book of Tolkien's pictures for *The Hobbit*.
The caption does not use the phrase. Its sentence tells what Elrond does,
not what the letters say, and Eldamo recommends against the phrase's
verb, `har-`, for new texts.

## The Reading

The caption's reading is `assets/sindarin/caption.reading.mp3`: a neural
voice, that of a Welsh speaker, saying the six sentences. GitHub's page
for an audio file kept in a repo has no player, so the banner's repo keeps
a copy of the file and plays it on a page of its own, which the link
beneath the caption opens: <https://nottoseethesun.github.io/pulsechain-validator-analytics/>.
That repo builds its page itself, from its README. For a project with no
builder of its own, `npm run tlst-listening-page` builds such a page here,
from the caption's files
([A Page That Plays the Reading](pronouncing.md#a-page-that-plays-the-reading)).
[The Reading](pronouncing.md#the-reading) says how the reading is made,
and what of the written caption it leaves out.
