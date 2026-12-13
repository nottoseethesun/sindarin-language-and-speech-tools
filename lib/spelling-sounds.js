/**
 * Turns a text into its sounds by a language's rules of spelling: what
 * every language's rules share.
 * @module lib/spelling-sounds
 *
 * What: Tolkien gave his Elvish languages a Roman spelling in which each
 * letter, or pair of letters, has one sound, and a rule of stress that
 * follows from the weight of a word's syllables (The Lord of the Rings,
 * Appendix E). A language's own module, such as `lib/sindarin-sounds.js`,
 * holds its letters and what its sounds are called by a voice. This
 * module holds the rest: it takes a word's sounds from those rules, finds
 * its syllables and its stress, and writes the word in the International
 * Phonetic Alphabet (IPA) and in the phoneme codes of the voice of
 * espeak-ng, a speech synthesizer, that the rules are written for.
 *
 * How: a language hands over its rules as an object (`SoundRules`).
 * `soundsOfWord` reads a word into segments with the rules' `segmentsOf`,
 * each a vowel or a consonant; finds where each syllable starts and which
 * one is stressed, the first of two, and of more the second from the end
 * when that syllable is heavy, else the third; and writes the segments
 * out in both forms. A word in the exceptions a caller hands over, such
 * as a name spelt by another language's rules, is given the sounds listed
 * for it.
 *
 * Fit: `lib/sindarin-sounds.js` and `lib/quenya-sounds.js` are the rules
 * of two languages. The module prints nothing, and reads a file only when
 * `readExceptions` is called.
 */

import fs from "node:fs";

/**
 * A language's rules of spelling and sound.
 *
 * @typedef {Object} SoundRules
 * @property {string} espeakVoice - The voice of espeak-ng whose phoneme codes the rules write, such as `cy`
 * @property {function(string): object[]} segmentsOf - A word's letters, in lower case and without apostrophes, as its segments: each a vowel, with its `letters`, whether it is a `diphthong` and its `length`, or a consonant, as `consonant` makes one
 * @property {Set<string>} unstressedWords - The short words that lean on the next word and take no stress
 * @property {string[]} opensAfter - The consonants that may follow another at the start of a syllable
 * @property {string[]} opensBefore - The consonants that one of those may follow there
 * @property {function(object, boolean): {ipa: string, espeak: string}} vowelForms - A vowel segment in IPA and in the voice's codes, given whether its syllable carries the word's main stress
 * @property {function(object): string} consonantCodes - A consonant segment in the voice's codes
 */

/**
 * A word: letters, which may open with an apostrophe, as the one that
 * marks a lost g in Sindarin's 'aladh, and may hold one.
 */
const WORD = /['’]?[\p{L}'’]*\p{L}/gu;

/** The error of a word with a letter the rules do not cover. */
export class NoRuleError extends Error {}

/**
 * A word in lower case, without its apostrophes.
 *
 * @param {string} word - The word as written
 * @returns {string} Its letters
 */
export function stripMarks(word) {
  return word.toLowerCase().replaceAll("’", "").replaceAll("'", "");
}

/**
 * A consonant segment.
 *
 * @param {string} sound - Its sound, in IPA
 * @param {boolean} [long] - Whether it is held, as a doubled consonant is
 * @param {number} [weight] - What it counts for in a syllable's weight, when not 1, or 2 for a long one
 * @returns {object} The segment
 */
export function consonant(sound, long = false, weight = long ? 2 : 1) {
  return { kind: "consonant", sound, long, weight };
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
 * @param {SoundRules} rules - The language's rules
 * @param {object[]} segments - The word's segments
 * @param {number[]} vowels - Where its vowels are among them
 * @param {string} word - The word as written
 * @returns {?number} The syllable, counted from 0, or null for a word with no stress
 */
function stressedSyllable(rules, segments, vowels, word) {
  const count = vowels.length;
  if (count === 0 || rules.unstressedWords.has(stripMarks(word))) return null;
  if (count <= 2) return 0;
  return heavy(segments, vowels, count - 2) ? count - 2 : count - 3;
}

/**
 * Where a syllable begins among the consonants before its vowel.
 *
 * @param {SoundRules} rules - The language's rules
 * @param {object[]} segments - The word's segments
 * @param {number} previousVowel - Where the vowel before is
 * @param {number} nextVowel - Where the syllable's own vowel is
 * @returns {number} Where the syllable begins
 */
function onsetStart(rules, segments, previousVowel, nextVowel) {
  const between = nextVowel - previousVowel - 1;
  if (between <= 1) return nextVowel - between;
  const last = segments[nextVowel - 1];
  const beforeLast = segments[nextVowel - 2];
  const pairOpens =
    rules.opensAfter.includes(last.sound) &&
    rules.opensBefore.includes(beforeLast.sound) &&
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
 * Reads the words not spelt by a language's rules, each with its sounds.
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
 * One word as its sounds, by a language's rules.
 *
 * @param {SoundRules} rules - The language's rules
 * @param {string} word - The word as written
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by the language's rules, in lower case, each with its sounds
 * @returns {{word: string, ipa: string, espeak: string, syllables: ?number, stress: ?number, exception: boolean}} The word, its IPA, its codes for the rules' voice of espeak-ng, its count of syllables and the number of its stressed syllable, counted from 1; the last two are null for an exception, and `stress` for a word with no stress
 * @throws {NoRuleError} When the rules do not cover one of its letters
 */
export function soundsOfWord(rules, word, exceptions = {}) {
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
  const segments = rules.segmentsOf(key);
  const vowels = segments.flatMap((segment, at) =>
    segment.kind === "vowel" ? [at] : [],
  );
  const main = stressedSyllable(rules, segments, vowels, word);
  const starts = vowels.map((vowel, which) =>
    which === 0 ? 0 : onsetStart(rules, segments, vowels[which - 1], vowel),
  );
  if (starts.length === 0) starts.push(0);
  const ipa = [];
  const espeak = [];
  segments.forEach((segment, at) => {
    const syllable = starts.indexOf(at);
    const mark = syllable === -1 ? "" : syllableMark(syllable, main, at === 0);
    if (segment.kind === "vowel") {
      const which = vowels.indexOf(at);
      const forms = rules.vowelForms(segment, which === main);
      const apart = at > 0 && segments[at - 1].kind === "vowel" ? "|" : "";
      ipa.push(mark + forms.ipa);
      espeak.push(apart + stressCode(which, main) + forms.espeak);
    } else {
      ipa.push(consonantIpa(segment, mark, at === 0));
      espeak.push(rules.consonantCodes(segment));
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
 * @param {SoundRules} rules - The language's rules
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by the language's rules, each with its sounds
 * @returns {object[]} Each word as `soundsOfWord` gives it
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function soundsOfText(rules, text, exceptions = {}) {
  return [...text.matchAll(WORD)].map(([word]) =>
    soundsOfWord(rules, word, exceptions),
  );
}

/**
 * A text with each word in IPA, its punctuation kept.
 *
 * @param {SoundRules} rules - The language's rules
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by the language's rules, each with its sounds
 * @returns {string} The text in IPA
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function textAsIpa(rules, text, exceptions = {}) {
  return text.replace(
    WORD,
    (word) => soundsOfWord(rules, word, exceptions).ipa,
  );
}

/**
 * A text with each word as the codes of the rules' voice of espeak-ng,
 * between `[[` and `]]`, its punctuation kept.
 *
 * @param {SoundRules} rules - The language's rules
 * @param {string} text - The text
 * @param {Object<string, {ipa: string, espeak: string}>} [exceptions] - Words not spelt by the language's rules, each with its sounds
 * @returns {string} The text for espeak-ng
 * @throws {NoRuleError} When the rules do not cover a letter of a word
 */
export function textAsEspeakCodes(rules, text, exceptions = {}) {
  return text.replace(
    WORD,
    (word) => `[[${soundsOfWord(rules, word, exceptions).espeak}]]`,
  );
}
