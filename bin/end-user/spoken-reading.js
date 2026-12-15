#!/usr/bin/env node
/**
 * The spoken reading of a text in one of Tolkien's languages:
 * `spoken-reading …`, the package's bin, which
 * `npm run spoken-reading -- …` runs in a clone of the repo.
 * @module bin/end-user/spoken-reading
 *
 * What: speaks the sentences of a gloss file, such as the worked
 * example's, in Sindarin or in another language that has rules of sounds
 * and a voice, with a neural voice; raises the upper part of the voice's
 * pitch range when the figures say so; and writes the reading as an MP3
 * file. `--help` gives its options, examples and exit codes;
 * `docs/language/pronouncing.md` gives the steps and what each is for.
 *
 * How: the rules of the language `--language` names
 * (`lib/language-sounds.js`) give each word's sounds as phoneme codes,
 * and `lib/spoken-reading.js` holds every step that needs no outside
 * program. This file declares the command line with commander and runs
 * the three outside programs: espeak-ng, which prints the codes as the
 * sounds of the voice of its own that the rules are written for; the
 * Piper voice, a model that onnxruntime-node runs, loaded only when a
 * reading is made; and ffmpeg, which raises the pitch and writes the MP3.
 * The voice is the one `fetch-outside-sources` keeps for the
 * language (`lib/outside-sources.js`), unless `--voice` names another. It
 * sets the run to end quietly when the program reading its output stops
 * reading.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Command, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import { soundRulesOf } from "../../lib/language-sounds.js";
import { commandLineSettings, languageOf } from "../../lib/languages.js";
import { keptPath, outsideFileAt, voiceOf } from "../../lib/outside-sources.js";
import {
  inVoiceForms,
  phonemeIds,
  pitchCommands,
  pitchOf,
  readFigures,
  riseFactors,
  sentencesOf,
  soundOfWav,
  speakerOf,
  spokenRuns,
  wavOf,
} from "../../lib/spoken-reading.js";
import { readExceptions, soundsOfWord } from "../../lib/spelling-sounds.js";

/** What ffmpeg's filters do to the sound when the pitch is raised. */
const RAISE_FILTERS =
  "asetnsamples=n=256:p=0,asendcmd=f=pitch-commands.txt,rubberband=pitch=1:pitchq=consistency:formant=preserved";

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
voice: fetch-outside-sources fetches one for each of the two languages,
with its settings, into tolkien-language-and-speech-tools/outside-sources/
in the folder $XDG_DATA_HOME names, or in ~/.local/share when that is
unset, empty or no absolute path, where the tool takes the language's
unless --voice names another.
The figures file gives the speaker, or null for a voice of one speaker,
the pace, the pauses and by how much the high pitches are raised. The
gloss gives the sentences, each under the language's key. espeak-ng and
ffmpeg must be installed; --espeak-ng and --ffmpeg name them when they are
not on the PATH.

Examples:
  The reading of the sentences of a gloss in Sindarin, with its figures
  and the sounds of the words names.json lists, into reading.mp3:
    $ spoken-reading --figures reading.json --gloss gloss.json --exceptions names.json --out reading.mp3
  The same, with a voice kept in another folder and espeak-ng in a folder
  of its own:
    $ spoken-reading --voice ~/voices/cy_GB-bu_tts-medium.onnx --figures reading.json --gloss gloss.json --exceptions names.json --out reading.mp3 --espeak-ng ~/espeak-ng/bin/espeak-ng
  From a clone of the repo, the reading of the worked example, in
  Sindarin, as the repo keeps it:
    $ npm run spoken-reading -- --figures assets/sindarin/caption.reading.json --gloss assets/sindarin/caption.gloss.json --exceptions assets/sindarin/caption.names.json --out assets/sindarin/caption.reading.mp3
  From a clone of the repo, the reading of its own caption, in Quenya:
    $ npm run spoken-reading -- --language quenya --figures assets/quenya/caption.reading.json --gloss assets/quenya/caption.gloss.json --exceptions assets/quenya/caption.names.json --out assets/quenya/caption.reading.mp3

Exit codes:
  0  the reading was written
  1  a mistake in the arguments, a file that is not there, could not be
     read or that its check refused, a language with no rules of sounds
     or no voice, a program that could not be run or that failed, or a
     sound the voice does not take`;

/**
 * Runs an outside program to its end.
 *
 * @param {string} program - The program
 * @param {string[]} args - Its arguments
 * @param {string} [cwd] - The folder it runs in
 * @returns {string} What it printed
 * @throws {Error} When it cannot be run, or ends with another exit code than 0
 */
function run(program, args, cwd) {
  const result = spawnSync(program, args, { cwd, encoding: "utf8" });
  if (result.error !== undefined)
    throw new Error(`Cannot run ${program}: ${result.error.message}`);
  if (result.status !== 0)
    throw new Error(`${program} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

/**
 * A sentence as the sounds the voice takes, its punctuation kept.
 *
 * @param {string} sentence - The sentence as written
 * @param {import('../../lib/spelling-sounds.js').SoundRules} rules - The rules of the sentence's language
 * @param {Object<string, {ipa: string, espeak: string}>} exceptions - Words not spelt by the language's rules, each with its sounds
 * @param {string} espeakNg - The espeak-ng program
 * @returns {string} The sounds, in IPA as the voice has them
 */
function phonemesOf(sentence, rules, exceptions, espeakNg) {
  return spokenRuns(sentence)
    .map(({ words, mark }) => {
      const codes = words
        .map((word) => `[[${soundsOfWord(rules, word, exceptions).espeak}]]`)
        .join(" ");
      const printed = run(espeakNg, [
        ...["-v", rules.espeakVoice],
        ...["-q", "--ipa", codes],
      ]);
      const sounds = printed
        .trim()
        .split(/\s*\n\s*/)
        .join(" ");
      return inVoiceForms(sounds, rules.espeakVoice) + mark;
    })
    .join(" ");
}

/**
 * Speaks sentences with a Piper voice.
 *
 * @param {string} voiceFile - The voice's .onnx file
 * @param {{rate: number, speaker: ?number, idMap: Object<string, number[]>}} voice - The voice's samples a second, the speaker's number, or null for a voice of one speaker, and its number for each sound
 * @param {Object<string, string|number>} figures - The reading's figures
 * @param {string[]} sentences - Each sentence as the sounds the voice takes
 * @returns {Promise<Buffer>} The reading, as the bytes of a WAV file
 * @throws {Error} When the voice cannot be run, or does not take one of the sounds
 */
async function spoken(voiceFile, voice, figures, sentences) {
  const pause = (seconds) => new Float32Array(Math.round(seconds * voice.rate));
  const { default: ort } = await import("onnxruntime-node");
  const session = await ort.InferenceSession.create(voiceFile);
  const whole = (numbers) => BigInt64Array.from(numbers.map(BigInt));
  const scales = [figures.noise, figures.pace, figures.length_noise];
  const chunks = [pause(figures.silence_before_seconds)];
  for (const sentence of sentences) {
    const { ids, missing } = phonemeIds(sentence, voice.idMap);
    if (missing.length > 0)
      throw new Error(`The voice does not take: ${missing.join(" ")}`);
    const feeds = {
      input: new ort.Tensor("int64", whole(ids), [1, ids.length]),
      input_lengths: new ort.Tensor("int64", whole([ids.length]), [1]),
      scales: new ort.Tensor("float32", Float32Array.from(scales), [3]),
    };
    if (voice.speaker !== null)
      feeds.sid = new ort.Tensor("int64", whole([voice.speaker]), [1]);
    const { output } = await session.run(feeds);
    chunks.push(Float32Array.from(output.data));
    chunks.push(pause(figures.silence_after_sentence_seconds));
  }
  return wavOf(chunks, voice.rate, figures.peak);
}

/**
 * Raises the reading's high pitches and writes it as an MP3 file.
 *
 * @param {string} ffmpeg - The ffmpeg program
 * @param {Buffer} wav - The reading, as the bytes of a WAV file
 * @param {Object<string, string|number>} figures - The reading's figures
 * @param {string} outFile - The MP3 file to write
 * @returns {number} The reading's length, in seconds
 * @throws {Error} When ffmpeg cannot be run, or fails
 */
function writeReading(ffmpeg, wav, figures, outFile) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "spoken-reading-"));
  try {
    const { samples, rate } = soundOfWav(wav);
    const factors = riseFactors(pitchOf(samples, rate), figures);
    fs.writeFileSync(path.join(folder, "reading.wav"), wav);
    fs.writeFileSync(
      path.join(folder, "pitch-commands.txt"),
      pitchCommands(factors),
    );
    const raise = figures.rise > 0 ? ["-af", RAISE_FILTERS] : [];
    run(
      ffmpeg,
      [
        ...["-hide_banner", "-loglevel", "error", "-y", "-i", "reading.wav"],
        ...raise,
        ...["-ar", String(figures.mp3_samples_per_second), "-ac", "1"],
        ...["-codec:a", "libmp3lame", "-b:a", `${figures.mp3_kilobits}k`],
        path.resolve(outFile),
      ],
      folder,
    );
    return samples.length / rate;
  } finally {
    fs.rmSync(folder, { recursive: true });
  }
}

/**
 * Makes a reading, from the files the options name.
 *
 * @param {{key: string, name: string}} language - The text's language, as the repo's settings define it (`languageOf`)
 * @param {Object<string, string>} options - The command line's options
 * @returns {Promise<number>} The reading's length, in seconds
 * @throws {Error} When a file cannot be read or its check refuses it, the language has no rules of sounds or no voice, the voice does not fit, or a program fails
 */
async function reading(language, options) {
  const rules = soundRulesOf(language);
  const figures = readFigures(options.figures);
  const exceptions = readExceptions(options.exceptions);
  const gloss = JSON.parse(fs.readFileSync(options.gloss, "utf8"));
  const texts = sentencesOf(gloss, language);
  const voiceFile = outsideFileAt(
    options.voice ?? keptPath(voiceOf(language)),
    "--voice",
  );
  const settingsFile = outsideFileAt(`${voiceFile}.json`, "--voice");
  const settings = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
  const voice = {
    rate: settings.audio.sample_rate,
    speaker: speakerOf(settings, figures, language, rules.espeakVoice),
    idMap: settings.phoneme_id_map,
  };
  const sentences = texts.map((text) =>
    phonemesOf(text, rules, exceptions, options.espeakNg),
  );
  const wav = await spoken(voiceFile, voice, figures, sentences);
  return writeReading(options.ffmpeg, wav, figures, options.out);
}

/**
 * Builds the command line.
 *
 * @param {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} read - The repo's settings, and why the user's were refused, if they were (`commandLineSettings`)
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand({ settings, refusal }) {
  const command = new Command("spoken-reading")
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
      "the Piper voice's .onnx file (default: the voice fetch-outside-sources fetches for the language)",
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
        const seconds = await reading(language, options);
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
