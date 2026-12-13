/**
 * The sounds of a Sindarin text written in Tolkien's Roman spelling.
 * @module lib/sindarin-sounds
 *
 * What: gives each word of a text as its syllables and stress, in the
 * International Phonetic Alphabet (IPA) and in the phoneme codes of
 * espeak-ng's Welsh voice, by the rules of The Lord of the Rings,
 * Appendix E: each letter, or pair of letters, has one sound, and a
 * word's stress follows from the weight of its syllables.
 * `docs/pronouncing.md` gives the rules.
 *
 * How: `soundsOfWord` reads a word's letters into segments, vowels and
 * consonants, finds the stressed syllable, and writes the segments out in
 * both forms. `textAsIpa` and `textAsEspeakCodes` put each word of a text
 * through it and keep the text's punctuation. A word in the `exceptions`
 * a caller hands over, such as a name spelt by another language's rules,
 * is given the sounds listed for it.
 *
 * Fit: `bin/end-user/sindarin-sounds.js` is its command line, and
 * `bin/end-user/sindarin-reading.js` speaks the codes it gives. The module prints
 * nothing, and reads a file only when `readExceptions` is called.
 */

import fs from "node:fs";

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
 * A word: letters, which may open with the apostrophe that marks a lost
 * g, as in 'aladh, and may hold one.
 */
const WORD = /['’]?[\p{L}'’]*\p{L}/gu;

/** The error of a word with a letter the rules do not cover. */
export class NoRuleError extends Error {}

/**
 * A word in lower case, without the apostrophe that marks a lost g.
 *
 * @param {string} word - The word as written
 * @returns {string} Its letters
 */
function stripMarks(word) {
  return word.toLowerCase().replaceAll("’", "").replaceAll("'", "");
}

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
 * A consonant segment.
 *
 * @param {string} sound - Its sound, in IPA
 * @param {boolean} [long] - Whether it is held, as a doubled consonant is
 * @param {number} [weight] - What it counts for in a syllable's weight, when not 1, or 2 for a long one
 * @returns {object} The segment
 */
function consonant(sound, long = false, weight = long ? 2 : 1) {
  return { kind: "consonant", sound, long, weight };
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
 * @param {string} word - The word as written
 * @returns {object[]} Its segments, each a vowel or a consonant
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
function segmentsOf(word) {
  const plain = stripMarks(word);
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
 * Whether a syllable is heavy: a long vowel, a diphthong, or two
 * consonants' weight after its vowel.
 *
 * @param {object[]} segments - The word's segments
 * @param {number[]} vowels - Where its vowels are among them
 * @param {number} which - The syllable, counted from 0
 * @returns {boolean} True for a heavy syllable
 */
function heavy(segments, vowels, which) {
  const vowel = segments[vowels[which]];
  if (vowel.diphthong || vowel.length > 1) return true;
  const after = segments.slice(vowels[which] + 1, vowels[which + 1]);
  return after.reduce((sum, segment) => sum + segment.weight, 0) >= 2;
}

/**
 * The syllable that carries a word's main stress.
 *
 * @param {object[]} segments - The word's segments
 * @param {number[]} vowels - Where its vowels are among them
 * @param {string} word - The word as written
 * @returns {?number} The syllable, counted from 0, or null for a word with no stress
 */
function stressedSyllable(segments, vowels, word) {
  const count = vowels.length;
  if (count === 0 || UNSTRESSED_WORDS.has(stripMarks(word))) return null;
  if (count <= 2) return 0;
  return heavy(segments, vowels, count - 2) ? count - 2 : count - 3;
}

/**
 * Where a syllable begins among the consonants before its vowel.
 *
 * @param {object[]} segments - The word's segments
 * @param {number} previousVowel - Where the vowel before is
 * @param {number} nextVowel - Where the syllable's own vowel is
 * @returns {number} Where the syllable begins
 */
function onsetStart(segments, previousVowel, nextVowel) {
  const between = nextVowel - previousVowel - 1;
  if (between <= 1) return nextVowel - between;
  const last = segments[nextVowel - 1];
  const beforeLast = segments[nextVowel - 2];
  const pairOpens =
    LIQUIDS_AND_GLIDES.includes(last.sound) &&
    STOPS_AND_SPIRANTS.includes(beforeLast.sound) &&
    !beforeLast.long;
  return pairOpens ? nextVowel - 2 : nextVowel - 1;
}

/**
 * The mark IPA writes before a syllable.
 *
 * @param {number} which - The syllable, counted from 0
 * @param {?number} main - The stressed syllable, or null
 * @param {boolean} opensWord - Whether the syllable opens the word
 * @returns {string} The main stress's mark, the weaker stress's, a dot, or nothing
 */
function syllableMark(which, main, opensWord) {
  if (main !== null && which === main) return "ˈ";
  if (main !== null && Math.abs(which - main) % 2 === 0) return "ˌ";
  return opensWord ? "" : ".";
}

/**
 * The code espeak-ng reads before a syllable's vowel.
 *
 * @param {number} which - The syllable, counted from 0
 * @param {?number} main - The stressed syllable, or null
 * @returns {string} The main stress's code, the weaker stress's, or nothing
 */
function stressCode(which, main) {
  if (main === null) return "";
  if (which === main) return "'";
  return Math.abs(which - main) % 2 === 0 ? "," : "";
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
 * A consonant in IPA. A doubled consonant between vowels closes one
 * syllable and opens the next, so the syllable's mark goes inside it.
 *
 * @param {object} segment - The consonant
 * @param {string} mark - The mark of the syllable it opens, or nothing
 * @param {boolean} opensWord - Whether it opens the word
 * @returns {string} The consonant, with the mark
 */
function consonantIpa(segment, mark, opensWord) {
  if (segment.long && mark !== "" && !opensWord)
    return segment.sound + mark + segment.sound;
  return mark + segment.sound + (segment.long ? "ː" : "");
}

/**
 * Reads the words not spelt by Sindarin's rules, each with its sounds.
 *
 * @param {string|undefined} file - The JSON file, or undefined when none was named
 * @returns {Object<string, {ipa: string, espeak: string}>} The words, in lower case, each with its IPA and its codes
 * @throws {Error} When the file cannot be read or is not JSON
 */
export function readExceptions(file) {
  if (file === undefined) return {};
  return Object.fromEntries(
    Object.entries(JSON.parse(fs.readFileSync(file, "utf8"))).map(
      ([word, sounds]) => [word.toLowerCase(), sounds],
    ),
  );
}

/**
 * One word as its sounds.
 *
 * @param {string} word - The word as written
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by Sindarin's rules, in lower case, each with its sounds
 * @returns {{word: string, ipa: string, espeak: string, syllables: ?number, stress: ?number, exception: boolean}} The word, its IPA, its codes for espeak-ng's Welsh voice, its count of syllables and the number of its stressed syllable, counted from 1; the last two are null for an exception, and `stress` for a word with no stress
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
export function soundsOfWord(word, exceptions = {}) {
  const key = stripMarks(word);
  if (Object.hasOwn(exceptions, key)) {
    const { ipa, espeak } = exceptions[key];
    return {
      word,
      ipa,
      espeak,
      syllables: null,
      stress: null,
      exception: true,
    };
  }
  const segments = segmentsOf(word);
  const vowels = segments.flatMap((segment, at) =>
    segment.kind === "vowel" ? [at] : [],
  );
  const main = stressedSyllable(segments, vowels, word);
  const starts = vowels.map((vowel, which) =>
    which === 0 ? 0 : onsetStart(segments, vowels[which - 1], vowel),
  );
  if (starts.length === 0) starts.push(0);
  const ipa = [];
  const espeak = [];
  segments.forEach((segment, at) => {
    const syllable = starts.indexOf(at);
    const mark = syllable === -1 ? "" : syllableMark(syllable, main, at === 0);
    if (segment.kind === "vowel") {
      const forms = vowelForms(segment);
      const apart = at > 0 && segments[at - 1].kind === "vowel" ? "|" : "";
      ipa.push(mark + forms.ipa);
      espeak.push(apart + stressCode(vowels.indexOf(at), main) + forms.espeak);
    } else {
      ipa.push(consonantIpa(segment, mark, at === 0));
      espeak.push(CONSONANT_ESPEAK[segment.sound] + (segment.long ? ":" : ""));
    }
  });
  return {
    word,
    ipa: ipa.join(""),
    espeak: espeak.join(""),
    syllables: vowels.length,
    stress: main === null ? null : main + 1,
    exception: false,
  };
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
  return [...text.matchAll(WORD)].map(([word]) =>
    soundsOfWord(word, exceptions),
  );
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
  return text.replace(WORD, (word) => soundsOfWord(word, exceptions).ipa);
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
  return text.replace(
    WORD,
    (word) => `[[${soundsOfWord(word, exceptions).espeak}]]`,
  );
}
