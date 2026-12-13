/**
 * The parts of a spoken reading that need no outside program.
 * @module lib/spoken-reading
 *
 * What: a reading is made by a neural voice, a Piper voice of the
 * language whose sounds Tolkien drew on for the text's language, from
 * the sounds that language's rules give (`lib/language-sounds.js`), and
 * the upper half of the voice's pitch range may then be raised. This
 * module holds each step of that as a function of its input alone: the
 * runs of words a sentence is spoken in, the sounds in the forms a voice
 * was trained on, the numbers the voice takes for a string of sounds, a
 * WAV file's bytes, the pitch of a recording, and how far to raise it
 * where. `docs/language/pronouncing.md` gives the steps.
 *
 * How: the figures of a reading, its speaker, pace, pauses and rise, are
 * read from a JSON file, checked against `FIGURES_SCHEMA` with
 * crypto-price-fetchers' shared reader of settings files, so none is
 * written in this code.
 *
 * Fit: `bin/end-user/spoken-reading.js` is its command line, which runs
 * the outside programs: espeak-ng, the voice and ffmpeg.
 */

import { readSettingsFile } from "crypto-price-fetchers/lib/settings-file";
import { KINDS } from "crypto-price-fetchers/lib/settings-schema";

/** A number from 0 to 1, as a kind of value in the figures. */
const SHARE = Object.freeze({
  type: "number",
  minimum: 0,
  maximum: 1,
  description: "a number from 0 to 1",
});

/** A number of at least 0, as a kind of value in the figures. */
const AT_LEAST_0 = Object.freeze({
  type: "number",
  minimum: 0,
  description: "a number of at least 0",
});

/**
 * The figures of a reading, each with the kind of value it takes. The
 * speaker is one of a voice's, by name, or null for a voice of one
 * speaker, which names none.
 */
const FIGURES = Object.freeze({
  speaker: KINDS.textOrNone,
  noise: KINDS.above0,
  pace: KINDS.above0,
  length_noise: KINDS.above0,
  silence_before_seconds: AT_LEAST_0,
  silence_after_sentence_seconds: AT_LEAST_0,
  peak: SHARE,
  rise: AT_LEAST_0,
  rise_from: SHARE,
  rise_full_at: SHARE,
  mp3_kilobits: KINDS.wholeAbove0,
  mp3_samples_per_second: KINDS.wholeAbove0,
});

/** The JSON Schema of a file of figures: every figure, and no other key. */
export const FIGURES_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: Object.keys(FIGURES),
  properties: FIGURES,
});

/** How long one step of a pitch track is, in seconds. */
const STEP_SECONDS = 0.01;

/** How many samples the pitch of one step is measured over. */
const PITCH_FRAME = 1024;

/** The lowest and highest pitch looked for, in Hz. */
const PITCH_RANGE = Object.freeze({ low: 110, high: 480 });

/** A word, as `lib/sindarin-sounds.js` reads one, or a mark that ends a run. */
const WORD_OR_MARK = /['’]?[\p{L}'’]*\p{L}|[,.:;]/gu;

/**
 * Reads a file of figures.
 *
 * @param {string} file - The JSON file
 * @returns {Object<string, string|number>} The figures
 * @throws {Error} When the file cannot be read, is not JSON, leaves a figure out, has a key that is no figure or a value of the wrong kind, every problem listed
 */
export function readFigures(file) {
  return readSettingsFile(file, { required: true, schema: FIGURES_SCHEMA });
}

/**
 * The runs of words a sentence is spoken in: what stands in round
 * brackets, such as a year or a reference, and the quotation marks are
 * not spoken, and each mark of punctuation ends a run, a colon as a
 * comma.
 *
 * @param {string} sentence - The sentence as written
 * @returns {{words: string[], mark: string}[]} Each run's words and the mark after it, empty for a last run with none
 */
export function spokenRuns(sentence) {
  const spoken = sentence.replace(/\s*\([^()]*\)/g, "").replaceAll('"', "");
  const runs = [];
  let words = [];
  for (const [token] of spoken.matchAll(WORD_OR_MARK)) {
    if (/^[,.:;]$/.test(token)) {
      runs.push({ words, mark: token === ":" ? "," : token });
      words = [];
    } else words.push(token);
  }
  if (words.length > 0) runs.push({ words, mark: "" });
  return runs;
}

/**
 * Sounds in IPA, as espeak-ng's Welsh voice prints them, with Sindarin's
 * vowels in the forms a Welsh voice was trained on: the long vowels as
 * Welsh has them, the short i and u as Welsh has them, and the diphthongs
 * ui and ei in Welsh's spelling of their sounds.
 *
 * @param {string} ipa - The sounds as printed
 * @returns {string} The sounds for the voice
 */
export function inWelshVowels(ipa) {
  return ipa
    .replaceAll("ɛː", "eː")
    .replaceAll("ɔː", "oː")
    .replaceAll("aː", "ɑː")
    .replaceAll("uɪ", "uɨ")
    .replaceAll("ɛj", "ɛɪ")
    .replace(/i(?!ː)/g, "ɪ")
    .replace(/u(?![ːɨ])/g, "ʊ");
}

/**
 * The sentences of a gloss in a language, in order.
 *
 * @param {{sentences: object[]}} gloss - The gloss, as its JSON file holds it
 * @param {{key: string, name: string}} language - The language, under whose key each sentence holds its text
 * @returns {string[]} The sentences
 * @throws {Error} When the gloss has no sentences, or one with no text in the language
 */
export function sentencesOf(gloss, language) {
  const sentences = Array.isArray(gloss.sentences) ? gloss.sentences : [];
  const texts = sentences.map((sentence) => sentence[language.key]);
  if (texts.length === 0) throw new Error("The gloss has no sentences");
  if (texts.some((one) => typeof one !== "string" || one === "")) {
    throw new Error(
      `The gloss has a sentence with no text in ${language.name}, under \`${language.key}\``,
    );
  }
  return texts;
}

/**
 * The number a voice knows a reading's speaker by, once the voice fits
 * the reading: it was trained on the voice of espeak-ng's that the
 * language's rules write their codes for, and the figures name one of its
 * speakers, or none for a voice of one speaker.
 *
 * @param {{espeak: {voice: string}, num_speakers: number, speaker_id_map: Object<string, number>}} voice - The voice's settings, as its `.onnx.json` file holds them
 * @param {{speaker: ?string}} figures - The reading's figures
 * @param {{name: string}} language - The text's language
 * @param {string} espeakVoice - The voice of espeak-ng's that the language's rules write their codes for
 * @returns {?number} The speaker's number, or null for a voice of one speaker
 * @throws {Error} When the voice was trained on another voice of espeak-ng's, has no speaker of that name, or has one speaker and the figures name one
 */
export function speakerOf(voice, figures, language, espeakVoice) {
  if (voice.espeak.voice !== espeakVoice) {
    throw new Error(
      `The voice was trained on espeak-ng's voice ${voice.espeak.voice}, and ${language.name}'s sounds are written for its voice ${espeakVoice}`,
    );
  }
  const named = JSON.stringify(figures.speaker);
  if (voice.num_speakers <= 1) {
    if (figures.speaker === null) return null;
    throw new Error(
      `The voice has one speaker and names none: the figures' speaker must be null, not ${named}`,
    );
  }
  if (!Object.hasOwn(voice.speaker_id_map, String(figures.speaker))) {
    throw new Error(
      `The voice has no speaker ${named}: it has ${Object.keys(voice.speaker_id_map).join(", ")}`,
    );
  }
  return voice.speaker_id_map[figures.speaker];
}

/** How each voice of espeak-ng's is given its sounds, where its own form of them differs. */
const VOICE_FORMS = Object.freeze({ cy: inWelshVowels });

/**
 * Sounds in IPA, as a voice of espeak-ng's prints them, in the forms the
 * Piper voice trained on that voice takes.
 *
 * @param {string} ipa - The sounds as printed
 * @param {string} espeakVoice - The voice of espeak-ng's that printed them, such as `cy`
 * @returns {string} The sounds for the voice: changed for the Welsh voice, and as printed for any other
 */
export function inVoiceForms(ipa, espeakVoice) {
  return Object.hasOwn(VOICE_FORMS, espeakVoice)
    ? VOICE_FORMS[espeakVoice](ipa)
    : ipa;
}

/**
 * A string of sounds as the numbers a Piper voice takes: its start mark,
 * each sound followed by its pad, and its end mark.
 *
 * @param {string} phonemes - The sounds, in IPA, with their punctuation
 * @param {Object<string, number[]>} idMap - The voice's number for each character it takes (`phoneme_id_map` in its settings)
 * @returns {{ids: number[], missing: string[]}} The numbers, and each character the voice does not take, which is left out
 */
export function phonemeIds(phonemes, idMap) {
  const ids = [...idMap["^"]];
  const missing = new Set();
  for (const sound of phonemes.normalize("NFD")) {
    if (Object.hasOwn(idMap, sound)) ids.push(...idMap[sound], ...idMap._);
    else missing.add(sound);
  }
  ids.push(...idMap.$);
  return { ids, missing: [...missing] };
}

/**
 * Sound as the bytes of a WAV file: one channel, 16 bits a sample.
 *
 * @param {Float32Array[]} chunks - The sound, in pieces, each sample from -1 to 1
 * @param {number} rate - Its samples a second
 * @param {number} peak - What the loudest sample is set to, as a share of full scale
 * @returns {Buffer} The file's bytes
 */
export function wavOf(chunks, rate, peak) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  let loudest = 0;
  for (const chunk of chunks)
    for (const value of chunk) loudest = Math.max(loudest, Math.abs(value));
  const gain = loudest > 0 ? peak / loudest : 1;
  const wav = Buffer.alloc(44 + total * 2);
  wav.write("RIFF", 0, "latin1");
  wav.writeUInt32LE(36 + total * 2, 4);
  wav.write("WAVEfmt ", 8, "latin1");
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36, "latin1");
  wav.writeUInt32LE(total * 2, 40);
  let at = 44;
  for (const chunk of chunks)
    for (const value of chunk) {
      wav.writeInt16LE(Math.round(value * gain * 32767), at);
      at += 2;
    }
  return wav;
}

/**
 * The sound of a WAV file of one channel and 16 bits a sample.
 *
 * @param {Buffer} wav - The file's bytes
 * @returns {{samples: Float32Array, rate: number}} Its samples, each from -1 to 1, and how many it has a second
 */
export function soundOfWav(wav) {
  const data = wav.indexOf("data", 12, "latin1") + 8;
  const samples = new Float32Array(Math.floor((wav.length - data) / 2));
  for (let i = 0; i < samples.length; i += 1)
    samples[i] = wav.readInt16LE(data + i * 2) / 32768;
  return { samples, rate: wav.readUInt32LE(24) };
}

/**
 * How well a frame matches itself a number of samples later, from -1 to 1.
 *
 * @param {Float32Array} samples - The sound
 * @param {number} start - Where the frame starts
 * @param {number} lag - How many samples later
 * @param {number} energy - The sum of the frame's squares
 * @returns {number} The match
 */
function matchAt(samples, start, lag, energy) {
  let cross = 0;
  let other = 0;
  for (let n = 0; n < PITCH_FRAME; n += 1) {
    cross += samples[start + n] * samples[start + n + lag];
    other += samples[start + n + lag] ** 2;
  }
  return cross / Math.sqrt(energy * other + 1e-12);
}

/**
 * The pitch of one frame of sound.
 *
 * @param {Float32Array} samples - The sound
 * @param {number} start - Where the frame starts
 * @param {number} rate - The sound's samples a second
 * @returns {number} The pitch in Hz, or 0 where no voice sounds
 */
function pitchAt(samples, start, rate) {
  let energy = 0;
  for (let n = 0; n < PITCH_FRAME; n += 1) energy += samples[start + n] ** 2;
  if (Math.sqrt(energy / PITCH_FRAME) < 0.012) return 0;
  const shortest = Math.floor(rate / PITCH_RANGE.high);
  const longest = Math.ceil(rate / PITCH_RANGE.low);
  const matches = [];
  for (let lag = shortest; lag <= longest; lag += 1)
    matches.push(matchAt(samples, start, lag, energy));
  const best = Math.max(...matches);
  if (best < 0.55) return 0;
  // The shortest lag that matches nearly as well as the best: a longer
  // one that matches as well is the same pitch an octave down.
  let at = matches.findIndex((match) => match >= best * 0.92);
  while (at + 1 < matches.length && matches[at + 1] > matches[at]) at += 1;
  return rate / (shortest + at);
}

/**
 * The pitch of a recording of one voice, step by step.
 *
 * @param {Float32Array} samples - The sound
 * @param {number} rate - Its samples a second
 * @returns {number[]} The pitch of each 10 milliseconds, in Hz, 0 where no voice sounds
 */
export function pitchOf(samples, rate) {
  const hop = Math.round(rate * STEP_SECONDS);
  const longest = Math.ceil(rate / PITCH_RANGE.low);
  const pitch = [];
  for (
    let start = 0;
    start + PITCH_FRAME + longest < samples.length;
    start += hop
  )
    pitch.push(pitchAt(samples, start, rate));
  // The middle value of five steps drops a lone wrong one.
  return pitch.map((value, i) => {
    if (value === 0) return 0;
    const near = pitch.slice(Math.max(0, i - 2), i + 3).filter((v) => v > 0);
    return near.sort((a, b) => a - b)[Math.floor(near.length / 2)];
  });
}

/**
 * The value that a share of a list of numbers lies below.
 *
 * @param {number[]} numbers - The numbers
 * @param {number} share - The share, from 0 to 1
 * @returns {number} The value
 */
export function valueAtShare(numbers, share) {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
}

/**
 * By how much to raise the pitch at each step, so that the upper part of
 * the voice's range is widened and the lower part is left as it is: no
 * rise at or below the pitch that `rise_from` of the voiced steps lie
 * below, the whole rise at or above the one that `rise_full_at` of them
 * lie below, a straight ramp between, carried across the steps with no
 * voice, and smoothed over five steps.
 *
 * @param {number[]} pitch - The pitch of each step, 0 where no voice sounds
 * @param {{rise: number, rise_from: number, rise_full_at: number}} figures - The rise, 0.2 for 20%, and the two shares
 * @returns {number[]} The factor for each step, 1 for no change
 */
export function riseFactors(pitch, figures) {
  const voiced = pitch.filter((value) => value > 0);
  const from = valueAtShare(voiced, figures.rise_from);
  const full = valueAtShare(voiced, figures.rise_full_at);
  const shareOf = (value) => {
    if (full <= from) return value > from ? 1 : 0;
    return Math.min(1, Math.max(0, (value - from) / (full - from)));
  };
  let last = 1;
  const raw = pitch.map((value) => {
    if (value > 0) last = 1 + figures.rise * shareOf(value);
    return last;
  });
  return raw.map((_, i) => {
    const near = raw.slice(Math.max(0, i - 2), i + 3);
    return near.reduce((sum, value) => sum + value, 0) / near.length;
  });
}

/**
 * The commands that tell ffmpeg's rubberband filter the pitch of each
 * step, as its asendcmd filter reads them.
 *
 * @param {number[]} factors - The factor for each step
 * @returns {string} One command to a line
 */
export function pitchCommands(factors) {
  return factors
    .map(
      (factor, i) =>
        `${(i * STEP_SECONDS).toFixed(3)} rubberband pitch ${factor.toFixed(4)};\n`,
    )
    .join("");
}
