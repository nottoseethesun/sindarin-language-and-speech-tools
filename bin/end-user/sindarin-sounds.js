/**
 * The sounds of a Sindarin text: `npm run sindarin-sounds -- <text-file>`.
 * @module bin/end-user/sindarin-sounds
 *
 * What: prints a text written in Sindarin, the Elvish language of
 * Tolkien's, as its
 * sounds: in the International Phonetic Alphabet, in the phoneme codes
 * that espeak-ng's Welsh voice reads, or as JSON with each word's
 * syllables and stress. `--help` gives its options, examples and exit
 * codes; `docs/pronouncing.md` says what it is used for.
 *
 * How: the rules are in `lib/sindarin-sounds.js`. This file declares the
 * command line with commander, reads the text and the file of exceptions,
 * and prints what the rules give. It sets the run to end quietly when the
 * program reading its output stops reading.
 */

import fs from "node:fs";
import { Command, InvalidArgumentError } from "commander";
import { endQuietlyWhenOutputCloses } from "crypto-price-fetchers/lib/closed-output";
import {
  readExceptions,
  soundsOfText,
  textAsEspeakCodes,
  textAsIpa,
} from "../../lib/sindarin-sounds.js";

/** Each form the text can be printed in, with what writes it. */
const FORMS = Object.freeze({
  ipa: textAsIpa,
  espeak: textAsEspeakCodes,
  json: (text, exceptions) =>
    JSON.stringify(soundsOfText(text, exceptions), null, 2),
});

/** What the help says after the options. */
const HELP_AFTER = `
The rules are those of The Lord of the Rings, Appendix E: each letter, or
pair of letters, has one sound, and a word's stress follows from the
weight of its syllables. A word the file of --exceptions lists, such as a
name spelt by another language's rules, is given the sounds listed for it;
every other word is converted by Sindarin's rules.

Examples:
  A text in the International Phonetic Alphabet, its punctuation kept:
    $ node bin/end-user/sindarin-sounds.js text.txt
  The same text for espeak-ng, each word as phoneme codes between [[ and
  ]], with the two names of the worked example said as English:
    $ node bin/end-user/sindarin-sounds.js text.txt --format espeak --exceptions assets/sindarin/caption.names.json
  One JSON object for each word, with its syllables and its stress,
  through npm:
    $ npm run sindarin-sounds -- text.txt --format json

Exit codes:
  0  the text was printed in the form asked for
  1  a mistake in the arguments, a file that could not be read, or a word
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
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand() {
  return new Command("sindarin-sounds")
    .description(
      "Prints a Sindarin text, in Tolkien's Roman spelling, as its sounds: in the International Phonetic Alphabet, in the phoneme codes of espeak-ng's Welsh voice, or as JSON.",
    )
    .argument("<text-file>", "a UTF-8 file of Sindarin text")
    .option(
      "--format <form>",
      "what to print: ipa, the text in the International Phonetic Alphabet; espeak, the text in espeak-ng's phoneme codes; or json, an object for each word",
      formOf,
      "ipa",
    )
    .option(
      "--exceptions <file>",
      'a JSON file of the words not spelt by Sindarin\'s rules, as {"word": {"ipa": "…", "espeak": "…"}}',
    )
    .addHelpText("after", HELP_AFTER)
    .action((textFile, { format, exceptions }) => {
      try {
        const text = fs.readFileSync(textFile, "utf8");
        const printed = FORMS[format](text, readExceptions(exceptions));
        console.log(printed.replace(/\n+$/, ""));
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
}

endQuietlyWhenOutputCloses();
await buildCommand().parseAsync(process.argv);
