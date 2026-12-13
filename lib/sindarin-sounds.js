/**
 * The sounds of a Sindarin text written in Tolkien's Roman spelling.
 * @module lib/sindarin-sounds
 *
 * What: gives each word of a text as its syllables and stress, in the
 * International Phonetic Alphabet (IPA) and in the phoneme codes of
 * espeak-ng's Welsh voice, by the rules of The Lord of the Rings,
 * Appendix E: each letter, or pair of letters, has one sound, and a
 * word's stress follows from the weight of its syllables.
 * `docs/language/pronouncing.md` gives the rules.
 *
 * How: this module holds what is Sindarin's own: its letters, the sound
 * each spells, and what the Welsh voice calls each sound. `segmentsOf`
 * reads a word's letters into segments, vowels and consonants.
 * `lib/spelling-sounds.js`, which every language's rules share, finds the
 * stressed syllable and writes the segments out in both forms; the
 * functions here hand it Sindarin's rules, `RULES`. `textAsIpa` and
 * `textAsEspeakCodes` put each word of a text through it and keep the
 * text's punctuation. A word in the `exceptions` a caller hands over,
 * such as a name spelt by another language's rules, is given the sounds
 * listed for it.
 *
 * Fit: `lib/language-sounds.js` names these rules as Sindarin's, for the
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
const SHORT_VOWELS = "aeiouy";

/** Each long vowel, written with an acute accent, and its short vowel. */
const LONG_VOWELS = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ý: "y" };

/** Each vowel written with a circumflex, and its short vowel. */
const OVERLONG_VOWELS = { â: "a", ê: "e", î: "i", ô: "o", û: "u", ŷ: "y" };

/** Every letter that is a vowel. */
const VOWEL_LETTERS = `${SHORT_VOWELS}áéíóúýâêîôûŷ`;

/**
 * The six diphthongs of Appendix E, with the rare "eu"; "aw" is "au" as
 * it is spelt at the end of a word.
 */
const DIPHTHONGS = ["ae", "ai", "ei", "oe", "ui", "au", "aw", "eu"];

/** Two letters that spell one consonant. */
const CONSONANT_DIGRAPHS = {
  th: "θ",
  dh: "ð",
  ch: "x",
  lh: "ɬ",
  rh: "r̥",
  hw: "ʍ",
  wh: "ʍ",
};

/** One letter that spells one consonant. */
const SINGLE_CONSONANTS = {
  p: "p",
  b: "b",
  t: "t",
  d: "d",
  c: "k",
  k: "k",
  g: "ɡ",
  v: "v",
  s: "s",
  h: "h",
  m: "m",
  n: "n",
  l: "l",
  r: "r",
  w: "w",
};

/** Each short vowel in IPA. */
const VOWEL_IPA = { a: "a", e: "ɛ", i: "i", o: "ɔ", u: "u", y: "y" };

/** Each diphthong in IPA. */
const DIPHTHONG_IPA = {
  ae: "aɛ̯",
  ai: "ai̯",
  ei: "ɛi̯",
  oe: "ɔɛ̯",
  ui: "ui̯",
  au: "au̯",
  aw: "au̯",
  eu: "ɛu̯",
};

/**
 * Each short vowel as a code of espeak-ng's Welsh voice. A long vowel has
 * the short one's sound, so it takes the same code with ":". The Welsh
 * voice has no front rounded [y]; "i" stands in for it.
 */
const VOWEL_ESPEAK = { a: "a", e: "E", i: "i", o: "O", u: "u", y: "i" };

/** Each diphthong as a code of espeak-ng's Welsh voice. */
const DIPHTHONG_ESPEAK = {
  ae: "AY",
  ai: "aI",
  ei: "Ej",
  oe: "OY",
  ui: "uI",
  au: "aU",
  aw: "aU",
  eu: "eU",
};

/** Each consonant's IPA as a code of espeak-ng's Welsh voice. */
const CONSONANT_ESPEAK = {
  p: "p",
  b: "b",
  t: "t",
  d: "d",
  k: "k",
  ɡ: "g",
  f: "f",
  v: "v",
  θ: "T",
  ð: "D",
  s: "s",
  x: "x",
  h: "h",
  m: "m",
  n: "n",
  ŋ: "N",
  l: "l",
  r: "r",
  w: "w",
  j: "j",
  ɬ: "l#",
  r̥: "hr",
  ʍ: "hw",
};

/** Short words that lean on the next word and take no stress. */
const UNSTRESSED_WORDS = new Set([
  "i",
  "in",
  "a",
  "ah",
  "ar",
  "na",
  "nan",
  "nu",
  "mi",
  "vi",
  "po",
  "bo",
  "o",
  "en",
  "e",
  "ir",
  "an",
  "sui",
]);

/** The consonants that may follow another at the start of a syllable. */
const LIQUIDS_AND_GLIDES = ["r", "l", "w"];

/** The consonants that one of those may follow there. */
const STOPS_AND_SPIRANTS = ["p", "b", "t", "d", "k", "ɡ", "f", "θ", "ð", "x"];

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
  const awBeforeVowel = pair === "aw" && isVowel(word[index + 2]);
  if (DIPHTHONGS.includes(pair) && !awBeforeVowel) {
    const diphthong = { kind: "vowel", letters: pair, diphthong: true };
    return { segments: [{ ...diphthong, length: 1 }], used: 2 };
  }
  const long = LONG_VOWELS[letter];
  const overlong = OVERLONG_VOWELS[letter];
  const plain = { kind: "vowel", diphthong: false };
  if (long !== undefined)
    return { segments: [{ ...plain, letters: long, length: 2 }], used: 1 };
  if (overlong !== undefined)
    return { segments: [{ ...plain, letters: overlong, length: 3 }], used: 1 };
  return { segments: [{ ...plain, letters: letter, length: 1 }], used: 1 };
}

/**
 * The consonant two letters spell at a place in a word, if they spell one.
 *
 * @param {string} word - The word's letters
 * @param {number} index - Where the consonant starts
 * @returns {?{segments: object[], used: number}} The consonant as one or two segments and its length in letters, or null
 */
function readTwoLetters(word, index) {
  const pair = word.slice(index, index + 2);
  if (pair === "ph") {
    const betweenVowels = isVowel(word[index - 1]) && isVowel(word[index + 2]);
    return { segments: [consonant("f", betweenVowels)], used: 2 };
  }
  if (pair === "ng") {
    const atAnEnd = index === 0 || index + 2 === word.length;
    const sounds = atAnEnd ? ["ŋ"] : ["ŋ", "ɡ"];
    return { segments: sounds.map((sound) => consonant(sound)), used: 2 };
  }
  if (pair === "nc")
    return { segments: [consonant("ŋ"), consonant("k")], used: 2 };
  const sound = CONSONANT_DIGRAPHS[pair];
  if (sound !== undefined) return { segments: [consonant(sound)], used: 2 };
  return null;
}

/**
 * The consonant one letter spells at a place in a word.
 *
 * @param {string} word - The word's letters
 * @param {number} index - Where the consonant is
 * @returns {{segments: object[], used: number}} The consonant as a segment, and its length in letters
 * @throws {NoRuleError} When the rules do not cover the letter
 */
function readOneLetter(word, index) {
  const letter = word[index];
  const next = word[index + 1];
  const beforeVowel = isVowel(next);
  if (letter === "f") {
    const voiced = next === undefined || !beforeVowel;
    return { segments: [consonant(voiced ? "v" : "f")], used: 1 };
  }
  if (letter === "i" && index === 0 && beforeVowel)
    return { segments: [consonant("j")], used: 1 };
  const sound = SINGLE_CONSONANTS[letter];
  if (sound === undefined)
    throw new NoRuleError(`no rule for the letter "${letter}" in "${word}"`);
  if (next === letter) return { segments: [consonant(sound, true)], used: 2 };
  // A single m between vowels comes from mb or mm, and still counts as
  // long for stress.
  if (letter === "m" && isVowel(word[index - 1]) && beforeVowel)
    return { segments: [consonant("m", false, 2)], used: 1 };
  return { segments: [consonant(sound)], used: 1 };
}

/**
 * The sounds of one word, in order.
 *
 * @param {string} plain - The word's letters, in lower case, without the apostrophe that marks a lost g
 * @returns {object[]} Its segments, each a vowel or a consonant
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
function segmentsOf(plain) {
  const segments = [];
  let index = 0;
  while (index < plain.length) {
    const letter = plain[index];
    const glide = letter === "i" && index === 0 && isVowel(plain[1]);
    const read =
      isVowel(letter) && !glide
        ? readVowel(plain, index)
        : (readTwoLetters(plain, index) ?? readOneLetter(plain, index));
    segments.push(...read.segments);
    index += read.used;
  }
  return segments;
}

/**
 * A vowel in IPA and in espeak-ng's codes.
 *
 * @param {object} segment - The vowel
 * @returns {{ipa: string, espeak: string}} Both forms
 */
function vowelForms(segment) {
  if (segment.diphthong)
    return {
      ipa: DIPHTHONG_IPA[segment.letters],
      espeak: DIPHTHONG_ESPEAK[segment.letters],
    };
  const long = segment.length > 1;
  return {
    ipa: VOWEL_IPA[segment.letters] + (long ? "ː" : ""),
    espeak: VOWEL_ESPEAK[segment.letters] + (long ? ":" : ""),
  };
}

/**
 * A consonant as a code of espeak-ng's Welsh voice, a held one with ":".
 *
 * @param {object} segment - The consonant
 * @returns {string} Its code
 */
function consonantCodes(segment) {
  return CONSONANT_ESPEAK[segment.sound] + (segment.long ? ":" : "");
}

/**
 * Sindarin's rules of spelling and sound, for `lib/spelling-sounds.js`.
 *
 * @type {import('./spelling-sounds.js').SoundRules}
 */
export const RULES = Object.freeze({
  espeakVoice: "cy",
  segmentsOf,
  unstressedWords: UNSTRESSED_WORDS,
  opensAfter: LIQUIDS_AND_GLIDES,
  opensBefore: STOPS_AND_SPIRANTS,
  vowelForms,
  consonantCodes,
});

/**
 * One word as its sounds.
 *
 * @param {string} word - The word as written
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Sindarin's rules, in lower case, each with its sounds
 * @returns {{word: string, ipa: string, espeak: string, syllables: ?number, stress: ?number, exception: boolean}} The word, its IPA, its codes for espeak-ng's Welsh voice, its count of syllables and the number of its stressed syllable, counted from 1; the last two are null for an exception, and `stress` for a word with no stress
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
export function soundsOfWord(word, exceptions = {}) {
  return soundsOfWordBy(RULES, word, exceptions);
}

/**
 * Every word of a text as its sounds, in order.
 *
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Sindarin's rules, each with its sounds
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
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Sindarin's rules, each with its sounds
 * @returns {string} The text in IPA
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function textAsIpa(text, exceptions = {}) {
  return textAsIpaBy(RULES, text, exceptions);
}

/**
 * A text with each word as the codes of espeak-ng's Welsh voice, between
 * `[[` and `]]`, its punctuation kept.
 *
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Sindarin's rules, each with its sounds
 * @returns {string} The text for espeak-ng
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function textAsEspeakCodes(text, exceptions = {}) {
  return textAsEspeakCodesBy(RULES, text, exceptions);
}
