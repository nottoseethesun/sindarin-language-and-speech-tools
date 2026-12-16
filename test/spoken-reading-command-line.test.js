/**
 * Tests of the reading tool's command line,
 * `bin/end-user/tlst-spoken-reading.js`, run as a user runs it, from the
 * repo's top folder, with an owner's `config.json` of the test's own: the
 * language it reads in, the refusals it makes before it runs espeak-ng,
 * the voice or ffmpeg, none of which the tests rely on, the figures it
 * takes from the settings, the temp folder of a reading it plays and does
 * not keep, and the README's step 4, which tries it.
 * @module test/spoken-reading-command-line.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readShippedSettings } from "../lib/languages.js";
import { FRIEND_SPOKEN } from "../lib/spoken-reading.js";
import { ownSettingsEnv } from "./helpers/own-settings.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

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

  /**
   * Runs the command line with the options a test gives alone, from the
   * repo's top folder, with a temp folder of its own as the one where the
   * system keeps temp files, in which a reading that is played and not
   * kept is written.
   *
   * @param {string[]} args - The options
   * @param {object} [own] - What the owner's `config.json` holds: no settings, unless a test gives some
   * @returns {{status: number, stdout: string, stderr: string, leftInTemp: string[]}} How it ended, what it printed, and what it left in the temp folder
   */
  function toolWith(args, own = {}) {
    const temp = fs.mkdtempSync(path.join(folder, "temp-"));
    const run = spawnSync(
      process.execPath,
      ["bin/end-user/tlst-spoken-reading.js", ...args],
      {
        cwd: REPO_TOP,
        encoding: "utf8",
        env: { ...process.env, ...ownSettingsEnv(own), TMPDIR: temp },
      },
    );
    return { ...run, leftInTemp: fs.readdirSync(temp) };
  }

  it("refuses, with exit code 1 and before it reads a file, a run given neither --gloss nor --text, both, a --text with no letter, or neither --out nor --play, naming the options", () => {
    for (const [args, refusal] of [
      [
        ["--play"],
        "error: give --gloss or --text: the sentences to speak, or the words",
      ],
      [
        ["--text", "mellon"],
        "error: give --out, --play or both: the file to write the reading to, or that it is played",
      ],
      [
        ["--gloss", "no-such-gloss.json", "--text", "mellon", "--play"],
        "error: option '--gloss <file>' cannot be used with option '--text <words>'",
      ],
      [
        ["--text", "1 2", "--play"],
        "error: option '--text <words>' argument '1 2' is invalid. Give words to speak, such as mellon.",
      ],
    ]) {
      const run = toolWith(args);
      assert.equal(run.status, 1, args.join(" "));
      assert.equal(run.stdout, "");
      assert.equal(run.stderr, `${refusal}\n`);
    }
  });

  it("speaks --text by the figures the settings give the language, refusing, with the name of --figures, a language they give none", () => {
    const { reading, ...unread } = readShippedSettings().languages.sindarin;
    assert.equal(reading.pace, 1.15);
    const run = toolWith(["--text", "mellon", "--play"], {
      languages: { sindarin: unread },
    });
    assert.equal(run.status, 1);
    assert.equal(
      run.stderr,
      "Error: The settings give Sindarin no figures for a reading: --figures names a file of them\n",
    );
    assert.deepEqual(run.leftInTemp, []);
  });

  it("writes a reading of --text that is played and not kept in a temp folder of its own, which it removes when the reading fails, with exit code 1", () => {
    const voice = path.join(folder, "welsh.onnx");
    fs.writeFileSync(voice, "");
    fs.writeFileSync(
      `${voice}.json`,
      JSON.stringify({
        audio: { sample_rate: 22050 },
        espeak: { voice: "cy" },
        num_speakers: 1,
        phoneme_id_map: {},
      }),
    );
    const run = toolWith([
      ...["--text", "mellon", "--play"],
      ...["--voice", voice, "--figures", "assets/quenya/caption.reading.json"],
      ...["--espeak-ng", "no-such-program"],
    ]);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, "");
    assert.match(run.stderr, /^Error: Cannot run no-such-program: /);
    assert.deepEqual(run.leftInTemp, []);
  });

  it("is tried by the README's step 4, whose one command speaks mellon, the Sindarin word for friend, and plays it", () => {
    assert.equal(FRIEND_SPOKEN, "tlst-spoken-reading --text mellon --play");
    const readme = fs.readFileSync(path.join(REPO_TOP, "README.md"), "utf8");
    const step = readme.slice(
      readme.indexOf("\n### 4. Hear the Word Spoken\n"),
      readme.indexOf("\n### Update\n"),
    );
    assert.match(step, /^\n### 4\. Hear the Word Spoken\n/);
    assert.deepEqual(
      [...step.matchAll(/```bash\n([^`]*)```/g)].map(([, code]) => code),
      [`${FRIEND_SPOKEN}\n`],
    );
  });
});
