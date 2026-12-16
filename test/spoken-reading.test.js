/**
 * Tests of the reading tool: the steps of `lib/spoken-reading.js` that
 * need no outside program, the file of figures the repo keeps for the
 * worked example's reading, and the refusals `makeReading` makes, called
 * directly and through `bin/end-user/tlst-spoken-reading.js`, before it runs
 * espeak-ng, the voice or ffmpeg, none of which the tests rely on.
 * @module test/spoken-reading.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { languageOf, readShippedSettings } from "../lib/languages.js";
import {
  inVoiceForms,
  inWelshVowels,
  makeReading,
  phonemeIds,
  pitchCommands,
  pitchOf,
  readFigures,
  riseFactors,
  sentencesOf,
  soundOfWav,
  speakerOf,
  spokenRuns,
  valueAtShare,
  wavOf,
} from "../lib/spoken-reading.js";
import { ownSettingsEnv } from "./helpers/own-settings.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The figures of the worked example's reading. */
const FIGURES_FILE = "assets/sindarin/caption.reading.json";

/** The figures that say where the pitch is raised, and by how much. */
const RISE = Object.freeze({ rise: 0.2, rise_from: 0.5, rise_full_at: 0.75 });

/**
 * A list of one value, repeated.
 *
 * @param {number} value - The value
 * @param {number} times - How many times
 * @returns {number[]} The list
 */
function repeated(value, times) {
  return Array.from({ length: times }, () => value);
}

/**
 * Half a second of silence, a second of a tone of 220.5 Hz with its
 * octave, and half a second of silence, at 22,050 samples a second.
 *
 * @returns {Float32Array} The sound
 */
function toneInSilence() {
  const sound = new Float32Array(44100);
  for (let n = 0; n < 22050; n += 1) {
    const turn = (2 * Math.PI * n) / 100;
    sound[11025 + n] = 0.5 * Math.sin(turn) + 0.25 * Math.sin(2 * turn);
  }
  return sound;
}

describe("a reading's steps", () => {
  it("speak a sentence in runs of words, each ended by its mark, a colon as a comma, without the quotation marks or what stands in round brackets, a year or a reference", () => {
    assert.deepEqual(
      spokenRuns(
        'I nyarna "Hanquenta" (Dangweth Pengoloð), mi i parma (vol. XII, pp. 396–402).',
      ),
      [
        { words: ["I", "nyarna", "Hanquenta"], mark: "," },
        { words: ["mi", "i", "parma"], mark: "." },
      ],
    );
    assert.deepEqual(
      spokenRuns(
        'I em, "Post Thent", vi "I Berian" Tolkien (1937): mi Imladris.',
      ),
      [
        { words: ["I", "em"], mark: "," },
        { words: ["Post", "Thent"], mark: "," },
        { words: ["vi", "I", "Berian", "Tolkien"], mark: "," },
        { words: ["mi", "Imladris"], mark: "." },
      ],
    );
    assert.deepEqual(spokenRuns("Sí 'aladh"), [
      { words: ["Sí", "'aladh"], mark: "" },
    ]);
  });

  it("end a run of words at a question mark and at an exclamation mark, and give the mark to the voice, as at a comma or a full stop", () => {
    assert.deepEqual(spokenRuns("Ai! Yá i Eldar allumë firir?"), [
      { words: ["Ai"], mark: "!" },
      { words: ["Yá", "i", "Eldar", "allumë", "firir"], mark: "?" },
    ]);
  });

  it("give Sindarin's vowels the forms a Welsh voice was trained on", () => {
    assert.equal(
      inWelshVowels("ˈiθil nu lˈuːθ ɡarˈalluɪn dˈɛjθad rˈiː"),
      "ˈɪθɪl nʊ lˈuːθ ɡarˈalluɨn dˈɛɪθad rˈiː",
    );
    assert.equal(inWelshVowels("sˈɛːr tˈɔːr tˈaːl"), "sˈeːr tˈoːr tˈɑːl");
  });

  it("give a Welsh voice its own forms of the sounds, and any other voice the sounds as espeak-ng prints them", () => {
    assert.equal(inVoiceForms("ˈiθil", "cy"), "ˈɪθɪl");
    assert.equal(inVoiceForms("ˈisɪl", "fi"), "ˈisɪl");
  });

  it("take a gloss's sentences in the reading's language, and refuse a gloss with none, or with a sentence that has none in that language", () => {
    const quenya = { key: "quenya", name: "Quenya" };
    assert.deepEqual(
      sentencesOf(
        { sentences: [{ quenya: "Elen síla." }, { quenya: "Namárië." }] },
        quenya,
      ),
      ["Elen síla.", "Namárië."],
    );
    assert.throws(() => sentencesOf({}, quenya), /has no sentences/);
    assert.throws(
      () => sentencesOf({ sentences: [{ sindarin: "Mae." }] }, quenya),
      /a sentence with no text in Quenya, under `quenya`/,
    );
  });

  it("give a reading's speaker by the voice's number for it, or none for a voice of one speaker, and refuse a voice that does not fit the reading", () => {
    const quenya = { key: "quenya", name: "Quenya" };
    const welsh = {
      espeak: { voice: "cy" },
      num_speakers: 2,
      speaker_id_map: { ann: 0, bob: 1 },
    };
    const finnish = {
      espeak: { voice: "fi" },
      num_speakers: 1,
      speaker_id_map: {},
    };
    const sindarin = { key: "sindarin", name: "Sindarin" };
    assert.equal(speakerOf(welsh, { speaker: "bob" }, sindarin, "cy"), 1);
    assert.equal(speakerOf(finnish, { speaker: null }, quenya, "fi"), null);
    assert.throws(
      () => speakerOf(welsh, { speaker: "cai" }, sindarin, "cy"),
      /^Error: The voice has no speaker "cai": it has ann, bob$/,
    );
    assert.throws(
      () => speakerOf(welsh, { speaker: null }, sindarin, "cy"),
      /^Error: The voice has no speaker null: it has ann, bob$/,
    );
    assert.throws(
      () => speakerOf(finnish, { speaker: "harri" }, quenya, "fi"),
      /^Error: The voice has one speaker and names none: the figures' speaker must be null, not "harri"$/,
    );
    assert.throws(
      () => speakerOf(welsh, { speaker: "ann" }, quenya, "fi"),
      /^Error: The voice was trained on espeak-ng's voice cy, and Quenya's sounds are written for its voice fi$/,
    );
  });

  it("give a voice its start mark, each sound with the pad after it, and its end mark, and name a character the voice does not take", () => {
    const idMap = { "^": [1], $: [2], _: [0], a: [14], ˈ: [120] };
    assert.deepEqual(phonemeIds("ˈa?", idMap), {
      ids: [1, 120, 0, 14, 0, 2],
      missing: ["?"],
    });
  });

  it("write sound as a WAV file of one channel, its loudest sample at the peak asked for, and read it back", () => {
    const wav = wavOf(
      [Float32Array.of(0, 0.25), Float32Array.of(-0.125)],
      22050,
      0.5,
    );
    assert.equal(wav.toString("latin1", 0, 4), "RIFF");
    assert.equal(wav.toString("latin1", 8, 12), "WAVE");
    const { samples, rate } = soundOfWav(wav);
    assert.equal(rate, 22050);
    assert.deepEqual(
      [...samples].map((sample) => Math.round(sample * 1000) / 1000),
      [0, 0.5, -0.25],
    );
  });

  it("find the pitch of a tone, 10 milliseconds at a time, and none in silence", () => {
    const pitch = pitchOf(toneInSilence(), 22050);
    const voiced = pitch.filter((value) => value > 0);
    assert.ok(voiced.length > 85 && voiced.length < 115, `${voiced.length}`);
    assert.ok(voiced.every((value) => Math.abs(value - 220.5) < 1));
    assert.equal(pitch[10], 0);
    assert.equal(pitch.at(-1), 0);
  });

  it("find the value a share of a list of numbers lies below", () => {
    assert.equal(valueAtShare([5, 1, 3, 2, 4], 0.5), 3);
    assert.equal(valueAtShare([5, 1, 3, 2, 4], 1), 5);
  });

  it("raise the pitch by nothing at or below the middle of the voice's range, and by the whole rise at its high points", () => {
    const pitch = [
      ...repeated(0, 3),
      ...repeated(200, 30),
      ...repeated(250, 10),
      ...repeated(300, 20),
    ];
    const factors = riseFactors(pitch, RISE);
    assert.equal(factors.length, pitch.length);
    assert.equal(factors[1], 1);
    assert.equal(factors[15], 1);
    assert.equal(factors[37], 1);
    assert.ok(Math.abs(factors[55] - 1.2) < 1e-9);
    assert.ok(factors.every((factor) => factor >= 1 && factor < 1.2001));
    assert.deepEqual(riseFactors(repeated(200, 8), RISE), repeated(1, 8));
  });

  it("write the pitch of each 10 milliseconds as a command to ffmpeg's rubberband filter", () => {
    assert.equal(
      pitchCommands([1, 1.2]),
      "0.000 rubberband pitch 1.0000;\n0.010 rubberband pitch 1.2000;\n",
    );
  });
});

describe("a reading's figures", () => {
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "sindarin-reading-"));
  });

  after(() => fs.rmSync(folder, { recursive: true }));

  it("are read from the file the repo keeps for the worked example's reading", () => {
    const figures = readFigures(path.join(REPO_TOP, FIGURES_FILE));
    assert.equal(figures.speaker, "benyw-gogledd-pro");
    assert.equal(figures.rise, 0.2);
    assert.equal(Object.keys(figures).length, 12);
  });

  it("name no speaker for the Quenya example's reading, whose voice has one", () => {
    const figures = readFigures(
      path.join(REPO_TOP, "assets/quenya/caption.reading.json"),
    );
    assert.equal(figures.speaker, null);
    assert.equal(figures.rise, 0);
    assert.equal(Object.keys(figures).length, 12);
  });

  it("are refused when one is left out, is of the wrong kind, or is no figure, with each problem named", () => {
    const figures = {
      ...readFigures(path.join(REPO_TOP, FIGURES_FILE)),
      pace: "slow",
      tune: 1,
    };
    delete figures.peak;
    const bad = path.join(folder, "bad.json");
    fs.writeFileSync(bad, JSON.stringify(figures));
    assert.throws(
      () => readFigures(bad),
      ({ message }) =>
        /pace/.test(message) && /tune/.test(message) && /peak/.test(message),
    );
    assert.throws(
      () => readFigures(path.join(folder, "none.json")),
      /none\.json/,
    );
  });
});

describe("a reading made by makeReading", () => {
  let folder;
  let sindarin;
  let files;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "make-reading-"));
    sindarin = languageOf(readShippedSettings(), "sindarin");
    files = {
      figures: path.join(REPO_TOP, FIGURES_FILE),
      gloss: path.join(REPO_TOP, "assets/sindarin/caption.gloss.json"),
      exceptions: path.join(REPO_TOP, "assets/sindarin/caption.names.json"),
      out: path.join(folder, "reading.mp3"),
      espeakNg: path.join(folder, "no-such-espeak-ng"),
      ffmpeg: path.join(folder, "no-such-ffmpeg"),
    };
  });

  after(() => fs.rmSync(folder, { recursive: true }));

  /**
   * Writes a voice of the test's own: an empty model, with settings that
   * name the worked example's speaker among two.
   *
   * @param {string} name - The model's file name
   * @param {string} espeakVoice - The voice of espeak-ng's the settings say it was trained on
   * @returns {string} The model's path
   */
  function voiceWith(name, espeakVoice) {
    const voice = path.join(folder, name);
    fs.writeFileSync(voice, "");
    fs.writeFileSync(
      `${voice}.json`,
      JSON.stringify({
        audio: { sample_rate: 22050 },
        espeak: { voice: espeakVoice },
        num_speakers: 2,
        speaker_id_map: { "benyw-gogledd-pro": 0, other: 1 },
        phoneme_id_map: {},
      }),
    );
    return voice;
  }

  it("refuses a call that leaves out a file or a program it needs, naming each it was not given", async () => {
    await assert.rejects(
      makeReading(sindarin, {
        ...files,
        espeakNg: undefined,
        ffmpeg: undefined,
      }),
      {
        message:
          "A reading needs each of figures, gloss, out, espeakNg, ffmpeg, the path of a file or a program, and was not given espeakNg, ffmpeg",
      },
    );
  });

  it("refuses a voice trained on another voice of espeak-ng's, and then runs the espeak-ng it is given, naming it when it cannot be run, with nothing written", async () => {
    await assert.rejects(
      makeReading(sindarin, {
        ...files,
        voice: voiceWith("finnish.onnx", "fi"),
      }),
      {
        message:
          "The voice was trained on espeak-ng's voice fi, and Sindarin's sounds are written for its voice cy",
      },
    );
    await assert.rejects(
      makeReading(sindarin, { ...files, voice: voiceWith("welsh.onnx", "cy") }),
      (error) => error.message.startsWith(`Cannot run ${files.espeakNg}: `),
    );
    assert.equal(fs.existsSync(files.out), false);
  });
});

describe("the reading tool's command line", () => {
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "spoken-reading-"));
  });

  after(() => fs.rmSync(folder, { recursive: true }));

  /**
   * Runs the command line on a worked example's files, from the repo's
   * top folder, with a voice of the test's own.
   *
   * @param {string} voice - The voice's file
   * @param {string} [example] - The example's folder in `assets/`, Sindarin's unless another is named
   * @param {string[]} [more] - More options
   * @param {object} [own] - What the owner's `config.json` holds: no settings, unless a test gives some
   * @returns {{status: number, stdout: string, stderr: string}} How it ended and what it printed
   */
  function readingWith(voice, example = "sindarin", more = [], own = {}) {
    return spawnSync(
      process.execPath,
      [
        "bin/end-user/tlst-spoken-reading.js",
        ...["--voice", voice],
        ...["--figures", `assets/${example}/caption.reading.json`],
        ...["--gloss", `assets/${example}/caption.gloss.json`],
        ...["--exceptions", `assets/${example}/caption.names.json`],
        ...["--out", path.join(folder, "no-such-reading.mp3")],
        ...["--espeak-ng", "no-such-program"],
        ...more,
      ],
      {
        cwd: REPO_TOP,
        encoding: "utf8",
        env: { ...process.env, ...ownSettingsEnv(own) },
      },
    );
  }

  it("reads the gloss in the language --language names, and refuses a gloss in another language and a language with no rules of sounds", () => {
    const none = path.join(folder, "no-such-voice.onnx");
    const quenya = readingWith(none, "quenya", ["--language", "quenya"]);
    assert.equal(quenya.status, 1);
    assert.equal(
      quenya.stderr,
      `Error: There is no file ${none}: tlst-install, or npm run tlst-install in a clone of the repo, fetches the copy this repo pins, and --voice names another.\n`,
    );
    assert.equal(
      readingWith(none, "sindarin", ["--language", "quenya"]).stderr,
      "Error: The gloss has a sentence with no text in Quenya, under `quenya`\n",
    );
    const telerin = {
      name: "Telerin",
      tag: "art-x-telerin",
      kind: "an Elvish language of J. R. R. Tolkien's",
      stages: [{ code: "t", name: "Telerin" }],
    };
    assert.equal(
      readingWith(none, "sindarin", ["--language", "telerin"], {
        languages: { telerin },
      }).stderr,
      "Error: No rules of sounds are written for Telerin: they are written for sindarin and quenya\n",
    );
  });

  it("ends with exit code 1, naming the command that fetches a voice, for a voice that is not there and for one with no settings file beside it, before it runs an outside program", () => {
    const none = path.join(folder, "another-voice.onnx");
    const run = readingWith(none);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, "");
    assert.equal(
      run.stderr,
      `Error: There is no file ${none}: tlst-install, or npm run tlst-install in a clone of the repo, fetches the copy this repo pins, and --voice names another.\n`,
    );
    const alone = path.join(folder, "voice.onnx");
    fs.writeFileSync(alone, "");
    const unsettled = readingWith(alone);
    assert.equal(unsettled.status, 1);
    assert.equal(
      unsettled.stderr,
      `Error: There is no file ${alone}.json: tlst-install, or npm run tlst-install in a clone of the repo, fetches the copy this repo pins, and --voice names another.\n`,
    );
  });
});
