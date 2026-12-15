/**
 * The rules of spelling and sound that are written, by language.
 * @module lib/language-sounds
 *
 * What: the sounds tool and the reading tool turn a text into its sounds
 * by the rules of the text's language. A language's rules are code, a
 * module of its own, so a language the repo's settings define
 * (`lib/languages.js`) can be sounded only when such a module is written.
 * This names the modules that are: Sindarin's, whose codes are those of
 * espeak-ng's Welsh voice, and Quenya's, whose codes are those of its
 * Finnish voice.
 *
 * How: `soundRulesOf` gives a language's rules by the language's key, and
 * refuses a language that has none, naming those that have.
 *
 * Fit: `bin/end-user/tlst-text-sounds.js`, for the language `--language`
 * names, and `makeReading` in `lib/spoken-reading.js`, for the language
 * it is given, take their rules here.
 */

import { RULES as QUENYA } from "./quenya-sounds.js";
import { RULES as SINDARIN } from "./sindarin-sounds.js";

/** Each language's rules, by the language's key in the settings. */
const RULES = Object.freeze({ sindarin: SINDARIN, quenya: QUENYA });

/**
 * A language's rules of spelling and sound.
 *
 * @param {{key: string, name: string}} language - The language, as the repo's settings define it (`languageOf`)
 * @returns {import('./spelling-sounds.js').SoundRules} Its rules
 * @throws {Error} When no rules are written for it, naming the languages that have them
 */
export function soundRulesOf(language) {
  if (Object.hasOwn(RULES, language.key)) return RULES[language.key];
  throw new Error(
    `No rules of sounds are written for ${language.name}: they are written for ${Object.keys(RULES).join(" and ")}`,
  );
}
