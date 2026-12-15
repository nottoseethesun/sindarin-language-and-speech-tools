#!/usr/bin/env node
/**
 * The sounds of a text in one of Tolkien's languages:
 * `tlst-text-sounds <text-file>`, the package's bin, which
 * `npm run tlst-text-sounds -- <text-file>` runs in a clone of the repo.
 * @module bin/end-user/tlst-text-sounds
 *
 * What: prints a text written in Sindarin, or in another of Tolkien's
 * languages whose rules of sounds are written, as its sounds: in the
 * International Phonetic Alphabet, in the phoneme codes that a voice of
 * espeak-ng reads, or as JSON with each word's syllables and stress.
 * `--help` gives its options, examples and exit codes;
 * `docs/language/pronouncing.md` says what it is used for.
 *
 * How: each language's rules are a module of its own, which
 * `lib/language-sounds.js` gives for the language `--language` names, of
 * those the repo's settings define (`lib/languages.js`), or for the one
 * the settings name when the option is left out.
 * `lib/spelling-sounds.js` applies them. This file declares the command
 * line with commander, reads the text and the file of exceptions, and
 * prints what the rules give. It sets the run to end quietly when the
 * program reading its output stops reading.
 */

import fs from "node:fs";
import { Command, InvalidArgumentError, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import { soundRulesOf } from "../../lib/language-sounds.js";
import { commandLineSettings, languageOf } from "../../lib/languages.js";
import {
  readExceptions,
  soundsOfText,
  textAsEspeakCodes,
  textAsIpa,
} from "../../lib/spelling-sounds.js";

/** Each form the text can be printed in, with what writes it. */
const FORMS = Object.freeze({
  ipa: textAsIpa,
  espeak: textAsEspeakCodes,
  json: (rules, text, exceptions) =>
    JSON.stringify(soundsOfText(rules, text, exceptions), null, 2),
});

/** What the help says after the options. */
const HELP_AFTER = `
The rules are those of The Lord of the Rings, Appendix E: each letter, or
pair of letters, has one sound, and a word's stress follows from the
weight of its syllables. A word the file of --exceptions lists, such as a
name spelt by another language's rules, is given the sounds listed for it;
every other word is converted by the rules of the text's language.

The language is the one --language names, of those that
config-example.json, which ships with the tools, defines, or that
your config.json adds, in tolkien-language-and-speech-tools/
in the folder $XDG_CONFIG_HOME names, or in ~/.config when that is
unset, empty or no absolute path. Rules of sounds are written for two: Sindarin,
whose codes are those of espeak-ng's Welsh voice, and Quenya, whose codes
are those of its Finnish voice.

Examples:
  A Sindarin text in the International Phonetic Alphabet, its punctuation
  kept:
    $ tlst-text-sounds text.txt
  The same text for espeak-ng, each word as phoneme codes between [[ and
  ]], with each word a file of exceptions lists given the sounds listed
  for it:
    $ tlst-text-sounds text.txt --format espeak --exceptions names.json
  From a clone of the repo, a Quenya text, as one JSON object for each
  word, with its syllables and its stress, through npm:
    $ npm run tlst-text-sounds -- quenya.txt --language quenya --format json

Exit codes:
  0  the text was printed in the form asked for
  1  a mistake in the arguments, a file that could not be read or that
     its check refused, a language with no rules of sounds, or a word
     with a letter the rules do not cover`;

/**
 * Checks the form asked for, as commander parses it.
 *
 * @param {string} value - The form typed
 * @returns {string} The form
 * @throws {InvalidArgumentError} When it is not one of the three forms
 */
function formOf(value) {
  if (!Object.hasOwn(FORMS, value))
    throw new InvalidArgumentError("Not one of ipa, espeak and json.");
  return value;
}

/**
 * Builds the command line.
 *
 * @param {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} read - The repo's settings, and why the user's were refused, if they were (`commandLineSettings`)
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand({ settings, refusal }) {
  const command = new Command("tlst-text-sounds")
    .description(
      "Prints a text in one of Tolkien's languages, in his Roman spelling, as its sounds: in the International Phonetic Alphabet, in the phoneme codes of a voice of espeak-ng, or as JSON.",
    )
    .argument("<text-file>", "a UTF-8 file of text in the language")
    .allowExcessArguments(false)
    .addOption(
      new Option("--language <language>", "the text's language")
        .choices(Object.keys(settings.languages))
        .default(settings.language),
    )
    .option(
      "--format <form>",
      "what to print: ipa, the text in the International Phonetic Alphabet; espeak, the text in espeak-ng's phoneme codes; or json, an object for each word",
      formOf,
      "ipa",
    )
    .option(
      "--exceptions <file>",
      'a JSON file of the words not spelt by the language\'s rules, as {"word": {"ipa": "…", "espeak": "…"}}',
    )
    .addHelpText("after", HELP_AFTER)
    .action((textFile, { language, format, exceptions }) => {
      try {
        const rules = soundRulesOf(languageOf(settings, language));
        const text = fs.readFileSync(textFile, "utf8");
        const printed = FORMS[format](rules, text, readExceptions(exceptions));
        console.log(printed.replace(/\n+$/, ""));
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
  if (refusal !== null)
    command.hook("preAction", (run) => run.error(`Error: ${refusal}`));
  return command;
}

/**
 * Reads the repo's settings. When the shipped defaults are refused, it
 * says why on stderr and sets exit code 1, and the tool runs nothing,
 * `--help` among the runs it refuses.
 *
 * @returns {?{settings: object, refusal: ?string}} The settings, as `commandLineSettings` gives them, or null when the shipped defaults are refused
 */
function settingsRead() {
  try {
    return commandLineSettings();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
    return null;
  }
}

endQuietlyWhenOutputCloses();
const read = settingsRead();
if (read !== null) await buildCommand(read).parseAsync(process.argv);
