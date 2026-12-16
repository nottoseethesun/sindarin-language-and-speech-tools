#!/usr/bin/env node
/**
 * The spoken reading of a text in one of Tolkien's languages:
 * `tlst-spoken-reading …`, the package's bin, which
 * `npm run tlst-spoken-reading -- …` runs in a clone of the repo.
 * @module bin/end-user/tlst-spoken-reading
 *
 * What: speaks the sentences of a gloss file, such as the worked
 * example's, or a few words given with `--text`, in Sindarin or in another
 * language that has rules of sounds and a voice, with a neural voice;
 * raises the upper part of the voice's pitch range when the figures say
 * so; writes the reading as an MP3 file; and plays it with `--play`.
 * `--help` gives its options, examples and exit codes;
 * `docs/language/pronouncing.md` gives the steps and what each is for.
 *
 * How: `makeReading`, in `lib/spoken-reading.js`, makes the reading: the
 * rules of the language `--language` names (`lib/language-sounds.js`)
 * give each word's sounds as phoneme codes, and it runs the three outside
 * programs: espeak-ng, which prints the codes as the sounds of the voice
 * of its own that the rules are written for; the Piper voice, a model
 * that onnxruntime-node runs, loaded only when a reading is made; and
 * ffmpeg, which raises the pitch and writes the MP3. `playReading` plays
 * it with ffplay. This file declares the command line with commander,
 * checks which of the gloss and the text, and of the file and the
 * playing, it is given, and hands `makeReading` its options. The figures
 * are the file `--figures` names, or the language's in the settings
 * (`lib/languages.js`); the voice is the one `tlst-install` keeps for the
 * language (`lib/outside-sources.js`), unless `--voice` names another.
 * With `--play` and no `--out`, the reading is written in a temp folder
 * that is removed once it is played. It sets the run to end quietly when
 * the program reading its output stops reading.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Command, InvalidArgumentError, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import { commandLineSettings, languageOf } from "../../lib/languages.js";
import {
  FRIEND_SPOKEN,
  makeReading,
  playReading,
} from "../../lib/spoken-reading.js";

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
The figures give the speaker, or null for a voice of one speaker,
the pace, the pauses and by how much the high pitches are raised: those
of the file --figures names, or, when it is left out, those the settings
give the language under its reading, as config-example.json gives
Sindarin and Quenya theirs. The gloss gives the sentences, each under
the language's key; --text gives words to speak in its place, as one
sentence. espeak-ng and ffmpeg must be installed, and when the figures'
rise is above 0, ffmpeg must have its rubberband filter, which raises
the pitch; --espeak-ng and --ffmpeg name them when they are not on the
PATH. --play plays the reading on the computer's sound device with
ffplay, which comes with ffmpeg, and --ffplay names it when it is not on
the PATH; with --out left out, the reading is written to a file of its
own, which is removed once it is played.

Examples:
  The Sindarin word for friend, mellon, spoken by the figures the
  settings give Sindarin, and played, as step 4 of the README's install
  does:
    $ ${FRIEND_SPOKEN}
  The Quenya word for friend, meldo, spoken and played the same way:
    $ tlst-spoken-reading --language quenya --text meldo --play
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
  0  the reading was written, and played when --play asks
  1  a mistake in the arguments, a file that is not there, could not be
     read or that its check refused, a language with no rules of sounds,
     no figures or no voice, a program that could not be run or that
     failed, or a sound the voice does not take`;

/**
 * Takes the words `--text` gives, as commander parses the option.
 *
 * @param {string} value - The option's value
 * @returns {string} The words
 * @throws {InvalidArgumentError} When the value holds no letter
 */
function wordsToSpeak(value) {
  if (/\p{L}/u.test(value)) return value;
  throw new InvalidArgumentError("Give words to speak, such as mellon.");
}

/**
 * What is wrong with the options' choice of what to speak and of where
 * the reading goes, which commander does not check: one of `--gloss` and
 * `--text`, and `--out`, `--play` or both.
 *
 * @param {{gloss?: string, text?: string, out?: string, play?: boolean}} options - The options, as commander parsed them
 * @returns {?string} The mistake, or null when there is none
 */
function readingMistake(options) {
  if (options.gloss === undefined && options.text === undefined)
    return "give --gloss or --text: the sentences to speak, or the words";
  if (options.out === undefined && options.play !== true)
    return "give --out, --play or both: the file to write the reading to, or that it is played";
  return null;
}

/**
 * Makes the reading, plays it when `--play` asks, and says how long it
 * is. With no `--out`, it is written in a temp folder of its own, which
 * is removed once it is played.
 *
 * @param {{settings: object}} read - The repo's settings (`commandLineSettings`)
 * @param {Object<string, *>} options - The options, as commander parsed them
 * @returns {Promise<void>}
 */
async function readAloud({ settings }, options) {
  const folder =
    options.out === undefined
      ? fs.mkdtempSync(path.join(os.tmpdir(), "tlst-spoken-reading-"))
      : null;
  const out = options.out ?? path.join(folder, "reading.mp3");
  try {
    const language = languageOf(settings, options.language);
    const seconds = await makeReading(language, { ...options, out });
    if (options.play === true) playReading(options.ffplay, out);
    const played = options.play === true ? ", played" : "";
    console.log(
      `${options.out ?? "The reading"}: ${seconds.toFixed(1)} seconds${played}`,
    );
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (folder !== null) fs.rmSync(folder, { recursive: true, force: true });
  }
}

/**
 * Builds the command line.
 *
 * @param {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} read - The repo's settings, and why the user's were refused, if they were (`commandLineSettings`)
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand(read) {
  const { settings, refusal } = read;
  const command = new Command("tlst-spoken-reading")
    .allowExcessArguments(false)
    .description(
      "Speaks the sentences of a gloss file, or the words --text gives, in one of Tolkien's languages, with a neural voice, raises the upper part of the voice's pitch range when the figures say so, writes the reading as an MP3 file, and plays it when --play asks.",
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
    .option(
      "--figures <file>",
      "the JSON file of the reading's figures: speaker, pace, pauses and rise (default: those the settings give the language)",
    )
    .addOption(
      new Option(
        "--gloss <file>",
        "the JSON file whose sentences are spoken, each under the language's key, such as `sindarin` (it or --text is required)",
      ).conflicts("text"),
    )
    .addOption(
      new Option(
        "--text <words>",
        "words to speak in place of a gloss, as one sentence, such as mellon",
      ).argParser(wordsToSpeak),
    )
    .option(
      "--exceptions <file>",
      "the JSON file of the words not spelt by the language's rules, each with its sounds (default: none)",
    )
    .option("--out <file>", "the MP3 file to write (it or --play is required)")
    .option("--play", "play the reading with ffplay once it is written")
    .option("--espeak-ng <program>", "the espeak-ng program", "espeak-ng")
    .option("--ffmpeg <program>", "the ffmpeg program", "ffmpeg")
    .option(
      "--ffplay <program>",
      "the ffplay program, which --play runs",
      "ffplay",
    )
    .addHelpText("after", HELP_AFTER)
    .action(async (options, run) => {
      const mistake = readingMistake(options);
      if (mistake !== null) run.error(`error: ${mistake}`);
      await readAloud(read, options);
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
