/**
 * The sounds of a Quenya text written in Tolkien's Roman spelling.
 * @module lib/quenya-sounds
 *
 * What: gives each word of a text as its syllables and stress, in the
 * International Phonetic Alphabet (IPA) and in the phoneme codes of
 * espeak-ng's Finnish voice, by the rules of The Lord of the Rings,
 * Appendix E: each letter, or pair of letters, has one sound, and a
 * word's stress follows from the weight of its syllables. The codes are
 * the Finnish voice's because the neural voice that reads Quenya is a
 * Finnish one: Tolkien drew on Finnish, with Latin and Greek, for
 * Quenya, and Finnish has Quenya's long vowels, its held consonants and
 * its diphthongs. `docs/language/quenya.md` gives the rules, and what this module
 * decides where they leave a choice.
 *
 * How: this module holds what is Quenya's own: its letters, the sound
 * each spells, and what the Finnish voice calls each sound. `segmentsOf`
 * reads a word's letters into segments, vowels and consonants.
 * `lib/spelling-sounds.js`, which every language's rules share, finds the
 * stressed syllable and writes the segments out in both forms; the
 * functions here hand it Quenya's rules, `RULES`.
 *
 * - A consonant with `y` or `w` after it, as `ty`, `ny`, `ly`, `ry` and
 *   `qu`, is read as two consonants, so the syllable before it is heavy.
 * - The Finnish voice has no sound for `þ`, `hy`, `hw` or `w`: it says
 *   them as `s`, `h` and `j`, `h` and `v`, and `v`. It says the `h` of
 *   `ht` as Finnish says its own.
 * - Finnish has a short i of its own where a syllable has no stress,
 *   which the codes write as `I`.
 * - A held `p`, `t` or `k` takes the voice's mark of length, and any
 *   other held consonant is written twice, as espeak-ng writes Finnish.
 *
 * Fit: `lib/language-sounds.js` names these rules as Quenya's, for the
 * sounds tool and the reading tool. The module prints nothing, and reads
 * no file.
 */

import {
  NoRuleError,
  consonant,
  soundsOfText as soundsOfTextBy,
  soundsOfWord as soundsOfWordBy,
  textAsEspeakCodes as textAsEspeakCodesBy,
  textAsIpa as textAsIpaBy,
} from "./spelling-sounds.js";

/** The short vowels. */
const SHORT_VOWELS = "aeiou";

/** Each long vowel, written with an acute accent, and its short vowel. */
const LONG_VOWELS = { á: "a", é: "e", í: "i", ó: "o", ú: "u" };

/**
 * Each vowel written with a diaeresis, which marks only that it is
 * sounded on its own, as the last letter of Eressëa's first e is, and
 * its plain vowel.
 */
const MARKED_VOWELS = { ë: "e", ä: "a", ö: "o", ï: "i", ü: "u" };

/** Every letter that is a vowel. */
const VOWEL_LETTERS = `${SHORT_VOWELS}áéíóúëäöïü`;

/** The six diphthongs of Appendix E. */
const DIPHTHONGS = ["ai", "oi", "ui", "au", "eu", "iu"];

/**
 * Two letters that spell one consonant, or two that the rules name
 * together: each with its sounds.
 */
const CONSONANT_PAIRS = {
  qu: ["k", "w"],
  hw: ["ʍ"],
  hy: ["ç"],
  ht: ["x", "t"],
  th: ["s"],
  nc: ["ŋ", "k"],
  nk: ["ŋ", "k"],
};

/** One letter that spells one consonant, or two for x, with its sounds. */
const SINGLE_CONSONANTS = {
  p: ["p"],
  b: ["b"],
  t: ["t"],
  d: ["d"],
  c: ["k"],
  k: ["k"],
  g: ["ɡ"],
  f: ["f"],
  v: ["v"],
  s: ["s"],
  þ: ["s"],
  h: ["h"],
  m: ["m"],
  n: ["n"],
  ñ: ["n"],
  l: ["l"],
  r: ["r"],
  w: ["w"],
  y: ["j"],
  x: ["k", "s"],
};

/** Each short vowel in IPA. */
const VOWEL_IPA = { a: "a", e: "ɛ", i: "i", o: "ɔ", u: "u" };

/** Each long vowel in IPA: the long e and o are closer than the short. */
const LONG_VOWEL_IPA = { a: "aː", e: "eː", i: "iː", o: "oː", u: "uː" };

/** Each diphthong in IPA. */
const DIPHTHONG_IPA = {
  ai: "ai̯",
  oi: "oi̯",
  ui: "ui̯",
  au: "au̯",
  eu: "eu̯",
  iu: "iu̯",
};

/** Each consonant's IPA as codes of espeak-ng's Finnish voice. */
const CONSONANT_ESPEAK = {
  p: "p",
  b: "b",
  t: "t",
  d: "d",
  k: "k",
  ɡ: "g",
  f: "f",
  v: "v",
  s: "s",
  h: "h",
  m: "m",
  n: "n",
  ŋ: "N",
  l: "l",
  r: "r",
  j: "j",
  w: "v",
  ʍ: "hv",
  ç: "hj",
  x: "h",
};

/** The consonants whose held form takes the Finnish voice's mark of length. */
const HELD_WITH_A_MARK = ["p", "t", "k"];

/** Short words that lean on the next word and take no stress. */
const UNSTRESSED_WORDS = new Set([
  "i",
  "ar",
  "mi",
  "nu",
  "ve",
  "an",
  "na",
  "or",
  "et",
]);

/** The consonants that may follow another at the start of a syllable. */
const GLIDES = ["j", "w"];

/** The consonants that one of those may follow there. */
const BEFORE_A_GLIDE = ["t", "n", "l", "r", "k", "h", "s"];

/**
 * Whether a letter is a vowel.
 *
 * @param {string|undefined} letter - The letter, or undefined past a word's end
 * @returns {boolean} True for a vowel
 */
function isVowel(letter) {
  return letter !== undefined && VOWEL_LETTERS.includes(letter);
}

/**
 * The vowel or diphthong that starts at a place in a word.
 *
 * @param {string} word - The word's letters
 * @param {number} index - Where the vowel starts
 * @returns {{segments: object[], used: number}} The vowel as a segment, and its length in letters
 */
function readVowel(word, index) {
  const letter = word[index];
  const pair = word.slice(index, index + 2);
  if (DIPHTHONGS.includes(pair)) {
    const diphthong = { kind: "vowel", letters: pair, diphthong: true };
    return { segments: [{ ...diphthong, length: 1 }], used: 2 };
  }
  const plain = { kind: "vowel", diphthong: false };
  const long = LONG_VOWELS[letter];
  if (long !== undefined)
    return { segments: [{ ...plain, letters: long, length: 2 }], used: 1 };
  const letters = MARKED_VOWELS[letter] ?? letter;
  return { segments: [{ ...plain, letters, length: 1 }], used: 1 };
}

/**
 * The consonant, or the two, that the letters at a place in a word spell.
 *
 * @param {string} word - The word's letters
 * @param {number} index - Where the consonant starts
 * @returns {{segments: object[], used: number}} The sounds as segments, and their length in letters
 * @throws {NoRuleError} When the rules do not cover the letter
 */
function readConsonant(word, index) {
  const pair = word.slice(index, index + 2);
  if (pair === "ng") {
    const sounds = index === 0 ? ["n"] : ["ŋ", "ɡ"];
    return { segments: sounds.map((sound) => consonant(sound)), used: 2 };
  }
  const paired = CONSONANT_PAIRS[pair];
  if (paired !== undefined)
    return { segments: paired.map((sound) => consonant(sound)), used: 2 };
  if (pair === "nq") return { segments: [consonant("ŋ")], used: 1 };
  const letter = word[index];
  const sounds = SINGLE_CONSONANTS[letter];
  if (sounds === undefined)
    throw new NoRuleError(`no rule for the letter "${letter}" in "${word}"`);
  if (sounds.length === 1 && word[index + 1] === letter)
    return { segments: [consonant(sounds[0], true)], used: 2 };
  return { segments: sounds.map((sound) => consonant(sound)), used: 1 };
}

/**
 * The sounds of one word, in order.
 *
 * @param {string} plain - The word's letters, in lower case
 * @returns {object[]} Its segments, each a vowel or a consonant
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
function segmentsOf(plain) {
  const segments = [];
  let index = 0;
  while (index < plain.length) {
    const read = isVowel(plain[index])
      ? readVowel(plain, index)
      : readConsonant(plain, index);
    segments.push(...read.segments);
    index += read.used;
  }
  return segments;
}

/**
 * A vowel in IPA and in the codes of espeak-ng's Finnish voice.
 *
 * @param {object} segment - The vowel
 * @param {boolean} stressed - Whether its syllable carries the word's main stress
 * @returns {{ipa: string, espeak: string}} Both forms
 */
function vowelForms(segment, stressed) {
  const { letters } = segment;
  if (segment.diphthong)
    return { ipa: DIPHTHONG_IPA[letters], espeak: letters };
  if (segment.length > 1)
    return { ipa: LONG_VOWEL_IPA[letters], espeak: `${letters}:` };
  const code = letters === "i" && !stressed ? "I" : letters;
  return { ipa: VOWEL_IPA[letters], espeak: code };
}

/**
 * A consonant as codes of espeak-ng's Finnish voice: a held p, t or k
 * with ":", and any other held consonant written twice.
 *
 * @param {object} segment - The consonant
 * @returns {string} Its codes
 */
function consonantCodes(segment) {
  const code = CONSONANT_ESPEAK[segment.sound];
  if (!segment.long) return code;
  return HELD_WITH_A_MARK.includes(segment.sound) ? `${code}:` : code + code;
}

/**
 * Quenya's rules of spelling and sound, for `lib/spelling-sounds.js`.
 *
 * @type {import('./spelling-sounds.js').SoundRules}
 */
export const RULES = Object.freeze({
  espeakVoice: "fi",
  segmentsOf,
  unstressedWords: UNSTRESSED_WORDS,
  opensAfter: GLIDES,
  opensBefore: BEFORE_A_GLIDE,
  vowelForms,
  consonantCodes,
});

/**
 * One word as its sounds.
 *
 * @param {string} word - The word as written
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Quenya's rules, in lower case, each with its sounds
 * @returns {{word: string, ipa: string, espeak: string, syllables: ?number, stress: ?number, exception: boolean}} The word, its IPA, its codes for espeak-ng's Finnish voice, its count of syllables and the number of its stressed syllable, counted from 1; the last two are null for an exception, and `stress` for a word with no stress
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
export function soundsOfWord(word, exceptions = {}) {
  return soundsOfWordBy(RULES, word, exceptions);
}

/**
 * Every word of a text as its sounds, in order.
 *
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Quenya's rules, each with its sounds
 * @returns {object[]} Each word as `soundsOfWord` gives it
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function soundsOfText(text, exceptions = {}) {
  return soundsOfTextBy(RULES, text, exceptions);
}

/**
 * A text with each word in IPA, its punctuation kept.
 *
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Quenya's rules, each with its sounds
 * @returns {string} The text in IPA
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function textAsIpa(text, exceptions = {}) {
  return textAsIpaBy(RULES, text, exceptions);
}

/**
 * A text with each word as the codes of espeak-ng's Finnish voice,
 * between `[[` and `]]`, its punctuation kept.
 *
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Quenya's rules, each with its sounds
 * @returns {string} The text for espeak-ng
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function textAsEspeakCodes(text, exceptions = {}) {
  return textAsEspeakCodesBy(RULES, text, exceptions);
}
