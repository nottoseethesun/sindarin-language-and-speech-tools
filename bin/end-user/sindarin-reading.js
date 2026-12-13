/**
 * The spoken reading of a Sindarin text: `npm run sindarin-reading -- …`.
 * @module bin/end-user/sindarin-reading
 *
 * What: speaks the Sindarin sentences of a gloss file, such as the worked
 * example's, with a neural Welsh voice, raises the upper part of
 * the voice's pitch range, and writes the reading as an MP3 file.
 * `--help` gives its options, examples and exit codes;
 * `docs/pronouncing.md` gives the steps and what each is for.
 *
 * How: `lib/sindarin-sounds.js` gives each word's sounds as phoneme codes,
 * and `lib/sindarin-reading.js` holds every step that needs no outside
 * program. This file declares the command line with commander and runs
 * the three outside programs: espeak-ng, which prints the codes as the
 * sounds of its Welsh voice; the Piper voice, a model that
 * onnxruntime-node runs, loaded only when a reading is made; and ffmpeg,
 * which raises the pitch and writes the MP3. The voice is the one
 * `npm run fetch-outside-sources` keeps (`lib/outside-sources.js`),
 * unless `--voice` names another. It sets the run to end quietly when
 * the program reading its output stops reading.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Command, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "crypto-price-fetchers/lib/closed-output";
import {
  OUTSIDE_FILES,
  keptPath,
  outsideFileAt,
} from "../../lib/outside-sources.js";
import {
  inWelshVowels,
  phonemeIds,
  pitchCommands,
  pitchOf,
  readFigures,
  riseFactors,
  soundOfWav,
  spokenRuns,
  wavOf,
} from "../../lib/sindarin-reading.js";
import { readExceptions, soundsOfWord } from "../../lib/sindarin-sounds.js";

/** What ffmpeg's filters do to the sound when the pitch is raised. */
const RAISE_FILTERS =
  "asetnsamples=n=256:p=0,asendcmd=f=pitch-commands.txt,rubberband=pitch=1:pitchq=consistency:formant=preserved";

/** What the help says after the options. */
const HELP_AFTER = `
The voice is a Piper voice of Welsh speakers, a file whose name ends in
.onnx, with its settings in a file of the same name and .json after it.
The repo keeps no voice: npm run fetch-outside-sources fetches one, with
its settings, into outside-sources/ at the repo's top folder, where the
tool takes it unless --voice names another. The figures file gives the
speaker, the pace, the pauses and by how much the high pitches are
raised. espeak-ng and ffmpeg must be installed; --espeak-ng and --ffmpeg
name them when they are not on the PATH.

Examples:
  The reading of the worked example, as the repo keeps it:
    $ node bin/end-user/sindarin-reading.js --figures assets/sindarin/caption.reading.json --gloss assets/sindarin/caption.gloss.json --exceptions assets/sindarin/caption.names.json --out assets/sindarin/caption.reading.mp3
  The same, through npm, with a voice kept in another folder and
  espeak-ng in a folder of its own:
    $ npm run sindarin-reading -- --voice ~/voices/cy_GB-bu_tts-medium.onnx --figures assets/sindarin/caption.reading.json --gloss assets/sindarin/caption.gloss.json --exceptions assets/sindarin/caption.names.json --out reading.mp3 --espeak-ng ~/espeak-ng/bin/espeak-ng

Exit codes:
  0  the reading was written
  1  a mistake in the arguments, a file that is not there, could not be
     read or that its check refused, a program that could not be run or
     that failed, or a sound the voice does not take`;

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
 * @param {Object<string, {ipa: string, espeak: string}>} exceptions - Words not spelt by Sindarin's rules, each with its sounds
 * @param {string} espeakNg - The espeak-ng program
 * @returns {string} The sounds, in IPA as the Welsh voice has them
 */
function phonemesOf(sentence, exceptions, espeakNg) {
  return spokenRuns(sentence)
    .map(({ words, mark }) => {
      const codes = words
        .map((word) => `[[${soundsOfWord(word, exceptions).espeak}]]`)
        .join(" ");
      const printed = run(espeakNg, ["-v", "cy", "-q", "--ipa", codes]);
      return (
        inWelshVowels(
          printed
            .trim()
            .split(/\s*\n\s*/)
            .join(" "),
        ) + mark
      );
    })
    .join(" ");
}

/**
 * Speaks sentences with a Piper voice.
 *
 * @param {string} voiceFile - The voice's .onnx file
 * @param {Object<string, string|number>} figures - The reading's figures
 * @param {string[]} sentences - Each sentence as the sounds the voice takes
 * @returns {Promise<Buffer>} The reading, as the bytes of a WAV file
 * @throws {Error} When the voice's files cannot be read, it has no such speaker, or it does not take one of the sounds
 */
async function spoken(voiceFile, figures, sentences) {
  const voice = JSON.parse(fs.readFileSync(`${voiceFile}.json`, "utf8"));
  const speaker = voice.speaker_id_map[figures.speaker];
  if (speaker === undefined)
    throw new Error(`The voice has no speaker ${figures.speaker}`);
  const rate = voice.audio.sample_rate;
  const pause = (seconds) => new Float32Array(Math.round(seconds * rate));
  const { default: ort } = await import("onnxruntime-node");
  const session = await ort.InferenceSession.create(voiceFile);
  const whole = (numbers) => BigInt64Array.from(numbers.map(BigInt));
  const scales = [figures.noise, figures.pace, figures.length_noise];
  const chunks = [pause(figures.silence_before_seconds)];
  for (const sentence of sentences) {
    const { ids, missing } = phonemeIds(sentence, voice.phoneme_id_map);
    if (missing.length > 0)
      throw new Error(`The voice does not take: ${missing.join(" ")}`);
    const { output } = await session.run({
      input: new ort.Tensor("int64", whole(ids), [1, ids.length]),
      input_lengths: new ort.Tensor("int64", whole([ids.length]), [1]),
      scales: new ort.Tensor("float32", Float32Array.from(scales), [3]),
      sid: new ort.Tensor("int64", whole([speaker]), [1]),
    });
    chunks.push(Float32Array.from(output.data));
    chunks.push(pause(figures.silence_after_sentence_seconds));
  }
  return wavOf(chunks, rate, figures.peak);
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
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "sindarin-reading-"));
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
 * Builds the command line.
 *
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand() {
  return new Command("sindarin-reading")
    .description(
      "Speaks the Sindarin sentences of a gloss file with a neural Welsh voice, raises the upper part of the voice's pitch range, and writes the reading as an MP3 file.",
    )
    .addOption(
      new Option("--voice <file>", "the Piper voice's .onnx file").default(
        keptPath(OUTSIDE_FILES.voice),
        "the voice npm run fetch-outside-sources fetches",
      ),
    )
    .requiredOption(
      "--figures <file>",
      "the JSON file of the reading's figures: speaker, pace, pauses and rise (required)",
    )
    .requiredOption(
      "--gloss <file>",
      "the JSON file whose sentences are spoken, each under `sindarin` (required)",
    )
    .requiredOption(
      "--exceptions <file>",
      "the JSON file of the words not spelt by Sindarin's rules, each with its sounds (required)",
    )
    .requiredOption("--out <file>", "the MP3 file to write (required)")
    .option("--espeak-ng <program>", "the espeak-ng program", "espeak-ng")
    .option("--ffmpeg <program>", "the ffmpeg program", "ffmpeg")
    .addHelpText("after", HELP_AFTER)
    .action(async (options) => {
      try {
        const figures = readFigures(options.figures);
        const exceptions = readExceptions(options.exceptions);
        const gloss = JSON.parse(fs.readFileSync(options.gloss, "utf8"));
        const voice = outsideFileAt(options.voice, "--voice");
        outsideFileAt(`${voice}.json`, "--voice");
        const sentences = gloss.sentences.map(({ sindarin }) =>
          phonemesOf(sindarin, exceptions, options.espeakNg),
        );
        const wav = await spoken(voice, figures, sentences);
        const seconds = writeReading(options.ffmpeg, wav, figures, options.out);
        console.log(`${options.out}: ${seconds.toFixed(1)} seconds`);
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
}

endQuietlyWhenOutputCloses();
await buildCommand().parseAsync(process.argv);
