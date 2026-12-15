#!/usr/bin/env node
/**
 * The spoken reading of a text in one of Tolkien's languages:
 * `tlst-spoken-reading …`, the package's bin, which
 * `npm run tlst-spoken-reading -- …` runs in a clone of the repo.
 * @module bin/end-user/tlst-spoken-reading
 *
 * What: speaks the sentences of a gloss file, such as the worked
 * example's, in Sindarin or in another language that has rules of sounds
 * and a voice, with a neural voice; raises the upper part of the voice's
 * pitch range when the figures say so; and writes the reading as an MP3
 * file. `--help` gives its options, examples and exit codes;
 * `docs/language/pronouncing.md` gives the steps and what each is for.
 *
 * How: `makeReading`, in `lib/spoken-reading.js`, makes the reading: the
 * rules of the language `--language` names (`lib/language-sounds.js`)
 * give each word's sounds as phoneme codes, and it runs the three outside
 * programs: espeak-ng, which prints the codes as the sounds of the voice
 * of its own that the rules are written for; the Piper voice, a model
 * that onnxruntime-node runs, loaded only when a reading is made; and
 * ffmpeg, which raises the pitch and writes the MP3. This file declares
 * the command line with commander and hands `makeReading` its options.
 * The voice is the one `tlst-install` keeps for the language
 * (`lib/outside-sources.js`), unless `--voice` names another. It sets the
 * run to end quietly when the program reading its output stops reading.
 */

import { Command, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import { commandLineSettings, languageOf } from "../../lib/languages.js";
import { makeReading } from "../../lib/spoken-reading.js";

/** What the help says after the options. */
const HELP_AFTER = `
The language is the one --language names, of those that
config-example.json, which ships with the tools, defines, or that
your config.json adds, in tolkien-language-and-speech-tools/
in the folder $XDG_CONFIG_HOME names, or in ~/.config when that is
unset, empty or no absolute path. A reading needs the language's rules of
sounds and a voice trained on the sounds those rules write: Sindarin is
read by a voice of Welsh speakers, and Quenya by a Finnish voice.

The voice is a Piper voice, a file whose name ends in .onnx, with its
settings in a file of the same name and .json after it. The repo keeps no
voice: tlst-install fetches one for each of the two languages,
with its settings, into tolkien-language-and-speech-tools/outside-sources/
in the folder $XDG_DATA_HOME names, or in ~/.local/share when that is
unset, empty or no absolute path, where the tool takes the language's
unless --voice names another.
The figures file gives the speaker, or null for a voice of one speaker,
the pace, the pauses and by how much the high pitches are raised. The
gloss gives the sentences, each under the language's key. espeak-ng and
ffmpeg must be installed, and when the figures' rise is above 0, ffmpeg
must have its rubberband filter, which raises the pitch; --espeak-ng and
--ffmpeg name them when they are not on the PATH.

Examples:
  The reading of the sentences of a gloss in Sindarin, with its figures
  and the sounds of the words names.json lists, into reading.mp3:
    $ tlst-spoken-reading --figures reading.json --gloss gloss.json --exceptions names.json --out reading.mp3
  The same, with a voice kept in another folder and espeak-ng in a folder
  of its own:
    $ tlst-spoken-reading --voice ~/voices/cy_GB-bu_tts-medium.onnx --figures reading.json --gloss gloss.json --exceptions names.json --out reading.mp3 --espeak-ng ~/espeak-ng/bin/espeak-ng
  From a clone of the repo, the reading of the worked example, in
  Sindarin, as the repo keeps it:
    $ npm run tlst-spoken-reading -- --figures assets/sindarin/caption.reading.json --gloss assets/sindarin/caption.gloss.json --exceptions assets/sindarin/caption.names.json --out assets/sindarin/caption.reading.mp3
  From a clone of the repo, the reading of its own caption, in Quenya:
    $ npm run tlst-spoken-reading -- --language quenya --figures assets/quenya/caption.reading.json --gloss assets/quenya/caption.gloss.json --exceptions assets/quenya/caption.names.json --out assets/quenya/caption.reading.mp3

Exit codes:
  0  the reading was written
  1  a mistake in the arguments, a file that is not there, could not be
     read or that its check refused, a language with no rules of sounds
     or no voice, a program that could not be run or that failed, or a
     sound the voice does not take`;

/**
 * Builds the command line.
 *
 * @param {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} read - The repo's settings, and why the user's were refused, if they were (`commandLineSettings`)
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand({ settings, refusal }) {
  const command = new Command("tlst-spoken-reading")
    .allowExcessArguments(false)
    .description(
      "Speaks the sentences of a gloss file, in one of Tolkien's languages, with a neural voice, raises the upper part of the voice's pitch range when the figures say so, and writes the reading as an MP3 file.",
    )
    .addOption(
      new Option("--language <language>", "the sentences' language")
        .choices(Object.keys(settings.languages))
        .default(settings.language),
    )
    .option(
      "--voice <file>",
      "the Piper voice's .onnx file (default: the voice tlst-install fetches for the language)",
    )
    .requiredOption(
      "--figures <file>",
      "the JSON file of the reading's figures: speaker, pace, pauses and rise (required)",
    )
    .requiredOption(
      "--gloss <file>",
      "the JSON file whose sentences are spoken, each under the language's key, such as `sindarin` (required)",
    )
    .requiredOption(
      "--exceptions <file>",
      "the JSON file of the words not spelt by the language's rules, each with its sounds (required)",
    )
    .requiredOption("--out <file>", "the MP3 file to write (required)")
    .option("--espeak-ng <program>", "the espeak-ng program", "espeak-ng")
    .option("--ffmpeg <program>", "the ffmpeg program", "ffmpeg")
    .addHelpText("after", HELP_AFTER)
    .action(async (options) => {
      try {
        const language = languageOf(settings, options.language);
        const seconds = await makeReading(language, options);
        console.log(`${options.out}: ${seconds.toFixed(1)} seconds`);
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
  if (refusal !== null)
    command.hook("preAction", (stopped) => stopped.error(`Error: ${refusal}`));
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
