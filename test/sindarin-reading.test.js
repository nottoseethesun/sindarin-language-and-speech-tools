/**
 * Tests of the Sindarin reading tool: the steps of
 * `lib/sindarin-reading.js`, which need no outside program, the file of
 * figures the repo keeps for the worked example's reading, and the
 * refusals `bin/end-user/sindarin-reading.js` makes before it runs espeak-ng, the
 * voice or ffmpeg, none of which the tests rely on.
 * @module test/sindarin-reading.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  inWelshVowels,
  phonemeIds,
  pitchCommands,
  pitchOf,
  readFigures,
  riseFactors,
  soundOfWav,
  spokenRuns,
  valueAtShare,
  wavOf,
} from "../lib/sindarin-reading.js";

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

describe("a Sindarin reading's steps", () => {
  it("speak a sentence in runs of words, each ended by its mark, a colon as a comma, without the year or the quotation marks", () => {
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

  it("give Sindarin's vowels the forms a Welsh voice was trained on", () => {
    assert.equal(
      inWelshVowels("ˈiθil nu lˈuːθ ɡarˈalluɪn dˈɛjθad rˈiː"),
      "ˈɪθɪl nʊ lˈuːθ ɡarˈalluɨn dˈɛɪθad rˈiː",
    );
    assert.equal(inWelshVowels("sˈɛːr tˈɔːr tˈaːl"), "sˈeːr tˈoːr tˈɑːl");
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

describe("a Sindarin reading's figures", () => {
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

describe("the Sindarin reading command line", () => {
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "sindarin-reading-"));
  });

  after(() => fs.rmSync(folder, { recursive: true }));

  /**
   * Runs the command line on the worked example's files, from the repo's
   * top folder, with a voice of the test's own.
   *
   * @param {string} voice - The voice's file
   * @returns {{status: number, stdout: string, stderr: string}} How it ended and what it printed
   */
  function readingWith(voice) {
    return spawnSync(
      process.execPath,
      [
        "bin/end-user/sindarin-reading.js",
        ...["--voice", voice],
        ...["--figures", FIGURES_FILE],
        ...["--gloss", "assets/sindarin/caption.gloss.json"],
        ...["--exceptions", "assets/sindarin/caption.names.json"],
        ...["--out", path.join(folder, "no-such-reading.mp3")],
        ...["--espeak-ng", "no-such-program"],
      ],
      { cwd: REPO_TOP, encoding: "utf8" },
    );
  }

  it("ends with exit code 1, naming the command that fetches a voice, for a voice that is not there and for one with no settings file beside it, before it runs an outside program", () => {
    const none = path.join(folder, "no-such-voice.onnx");
    const run = readingWith(none);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, "");
    assert.equal(
      run.stderr,
      `Error: There is no file ${none}: npm run fetch-outside-sources fetches the copy this repo pins, and --voice names another.\n`,
    );
    const alone = path.join(folder, "voice.onnx");
    fs.writeFileSync(alone, "");
    const unsettled = readingWith(alone);
    assert.equal(unsettled.status, 1);
    assert.equal(
      unsettled.stderr,
      `Error: There is no file ${alone}.json: npm run fetch-outside-sources fetches the copy this repo pins, and --voice names another.\n`,
    );
  });
});
