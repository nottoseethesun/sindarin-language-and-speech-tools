/**
 * Tests of the installer of what the tools need beside the package: the
 * command line of `lib/install.js`, which `tlst-install` runs.
 * @module test/install.test
 *
 * The tests ask nothing outside the computer, and run no package manager,
 * espeak-ng or ffmpeg: a stand-in answers for each program the installer
 * looks at or runs, and throws for any other; a stand-in fetch serves
 * stand-in files, kept in temp folders of the tests' own; and the answers
 * come from a stream in place of the terminal. The functions that look at
 * and run a program are tested on Node itself, in
 * `test/install-programs.test.js`.
 */

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PassThrough, Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { DOWNLOAD_LIMIT_MS } from "../lib/fetch-outside-sources.js";
import {
  EVERY_PART_THERE,
  FIRST_TRY,
  INSTALL_MANUALLY,
  PROGRAM_INSTALLS,
  runInstall,
  terminalAsker,
} from "../lib/install.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The temp folders made and not yet removed. */
const tempFolders = [];

after(() => {
  for (const folder of tempFolders.splice(0))
    fs.rmSync(folder, { recursive: true, force: true });
});

/** What each stand-in outside file holds, by its name. */
const TEXTS = Object.freeze({
  "lexicon.xml": '<word-data version="0.0.0"/>\n',
  "voice.onnx": "a stand-in voice",
  "voice.onnx.json": '{"audio":{"sample_rate":22050}}',
});

/** The stand-in outside files' pins. */
const FILES = Object.freeze(
  Object.entries(TEXTS).map(([name, text]) =>
    Object.freeze({
      name,
      from: "the stand-in",
      url: `https://stand-in.example/${name}`,
      bytes: Buffer.byteLength(text),
      sha256: createHash("sha256").update(text).digest("hex"),
    }),
  ),
);

/** What `ffmpeg -hide_banner -filters` prints of the rubberband filter. */
const RUBBERBAND =
  " ... rubberband        A->A       Apply time-stretching and pitch-shifting.\n";

/**
 * A folder for the outside files, in a temp folder of its own, keeping
 * those named.
 *
 * @param {string[]} kept - The names of the files it keeps
 * @returns {string} The folder's path
 */
function folderKeeping(kept) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "install-"));
  tempFolders.push(top);
  const folder = path.join(top, "outside-sources");
  fs.mkdirSync(folder);
  for (const name of kept)
    fs.writeFileSync(path.join(folder, name), TEXTS[name]);
  return folder;
}

/**
 * A fetch that serves the stand-in files, keeping the urls asked for.
 *
 * @returns {function(string, Object): Promise<Response>} The fetch, whose `requests` are the urls
 */
function servingFiles() {
  const requests = [];
  const fetch = async (url) => {
    requests.push(url);
    const name = url.slice(url.lastIndexOf("/") + 1);
    return new Response(Buffer.from(TEXTS[name]), { status: 200 });
  };
  fetch.requests = requests;
  return fetch;
}

/**
 * What a program the installer looks at gives, as `probeProgram` gives it.
 *
 * @param {boolean} there - Whether the program is there
 * @param {string} [stdout] - What it prints
 * @returns {{status: number|null, stdout: string}} The probe
 */
function probed(there, stdout = "") {
  return { status: there ? 0 : null, stdout };
}

/**
 * A stand-in computer: the programs it has, which the stand-in run
 * installs, and the commands run.
 *
 * @param {Object} has - What it has
 * @param {boolean} [has.espeakNg] - Whether espeak-ng is there
 * @param {string|null} [has.ffmpeg] - What `ffmpeg -filters` prints, or null when ffmpeg is not there
 * @param {string[]} [has.programs] - Other programs on it, such as `apt`
 * @param {Object<string, string>} [has.failing] - What goes wrong when a command is run, by the command and its arguments, a space between each two
 * @param {boolean} [has.installs] - Whether a run of the package manager installs espeak-ng and ffmpeg
 * @returns {{probe: Function, run: Function, ran: string[][]}} The stand-ins, and the commands run
 */
function computer({
  espeakNg = false,
  ffmpeg = null,
  programs = [],
  failing = {},
  installs = true,
} = {}) {
  const state = { espeakNg, ffmpeg };
  const ran = [];
  const probe = (program, args) => {
    if (program === "espeak-ng")
      return probed(state.espeakNg, "eSpeak NG text-to-speech: 1.51\n");
    if (program === "ffmpeg")
      return probed(state.ffmpeg !== null, state.ffmpeg ?? "");
    if (programs.includes(program)) return probed(true);
    if (["apt", "brew", "choco", "net"].includes(program)) return probed(false);
    throw new Error(`no stand-in for ${program} ${args.join(" ")}`);
  };
  const run = (program, args) => {
    ran.push([program, ...args]);
    const command = [program, ...args].join(" ");
    if (Object.hasOwn(failing, command)) return failing[command];
    if (installs) Object.assign(state, { espeakNg: true, ffmpeg: RUBBERBAND });
    return undefined;
  };
  return { probe, run, ran };
}

/**
 * Takes what is written to it.
 *
 * @returns {{text: string, write: function(string): void}} The taker
 */
function taker() {
  return {
    text: "",
    write(text) {
      this.text += text;
    },
  };
}

/**
 * Runs the command line with stand-ins.
 *
 * @param {Object} given - What the run uses
 * @param {string[]} [given.args] - The arguments after the command's name
 * @param {string} [given.answers] - The terminal's input
 * @param {Object} given.on - The stand-in computer, as `computer` gives it
 * @param {string} [given.platform] - The system
 * @param {string} given.folder - The folder of the outside files
 * @param {Function} [given.fetch] - The stand-in fetch
 * @param {number} [given.limitMs] - How long a download may take
 * @returns {Promise<{code: number, stdout: string, stderr: string}>} How the run ended, and what it wrote
 */
async function install({
  args = [],
  answers = "",
  on,
  platform = "linux",
  folder,
  fetch = servingFiles(),
  limitMs = 10_000,
}) {
  const stdout = taker();
  const stderr = taker();
  const code = await runInstall(["node", "tlst-install", ...args], {
    input: Readable.from([answers]),
    run: on.run,
    probe: on.probe,
    platform,
    fetch,
    files: FILES,
    folder,
    limitMs,
    stdout,
    stderr,
  });
  return { code, stdout: stdout.text, stderr: stderr.text };
}

/** Every stand-in file's name. */
const EVERY_FILE = Object.keys(TEXTS);

describe("the installer's questions", () => {
  it("take y or yes, in either case, as yes, and any other answer as no, a line each, when the lines come at once, as from a pipe", async () => {
    const output = taker();
    const asker = terminalAsker(
      Readable.from(["y\nYES\n yes \nn\n\nyess\nmaybe\n"]),
      output,
    );
    const answers = [];
    for (let asked = 0; asked < 7; asked += 1)
      answers.push(await asker.ask(`Question ${asked}?`));
    asker.close();
    assert.deepEqual(answers, [true, true, true, false, false, false, false]);
    assert.match(output.text, /^Question 0\? \[y\/N\] Question 1\? \[y\/N\] /);
  });

  it("take the end of the input as no, and end the question's line", async () => {
    const output = taker();
    const asker = terminalAsker(Readable.from([]), output);
    assert.equal(await asker.ask("Fetch them?"), false);
    assert.equal(await asker.ask("Run it?"), false);
    asker.close();
    assert.equal(output.text, "Fetch them? [y/N] \nRun it? [y/N] \n");
  });

  it("read the input only while a question waits for its answer, so that a program the installer runs reads the terminal alone", async () => {
    const input = new PassThrough();
    const asker = terminalAsker(input, taker());
    assert.equal(input.isPaused(), true);
    const answer = asker.ask("Fetch them?");
    assert.equal(input.isPaused(), false);
    input.write("y\n");
    assert.equal(await answer, true);
    assert.equal(input.isPaused(), true);
    asker.close();
  });
});

describe("tlst-install", () => {
  it("asks nothing, installs nothing and exits with 0 when every part is there", async () => {
    const on = computer({ espeakNg: true, ffmpeg: RUBBERBAND });
    const fetch = servingFiles();
    const run = await install({ on, fetch, folder: folderKeeping(EVERY_FILE) });
    assert.equal(run.code, 0);
    assert.doesNotMatch(run.stdout, /\[y\/N\]/);
    assert.deepEqual([on.ran, fetch.requests], [[], []]);
    assert.match(
      run.stdout,
      /\n {2}ok {7}espeak-ng: eSpeak NG text-to-speech: 1\.51\n/,
    );
    assert.match(
      run.stdout,
      /\n {2}ok {7}ffmpeg: with its rubberband filter\n/,
    );
    assert.equal(run.stdout.includes(`\n${EVERY_PART_THERE}\n`), true);
  });

  it("ends, when every part is there, with the command to try the tools with, the lookup of friend, which the README's step 3 runs", async () => {
    const on = computer({ espeakNg: true, ffmpeg: RUBBERBAND });
    const run = await install({ on, folder: folderKeeping(EVERY_FILE) });
    const end = run.stdout.slice(run.stdout.lastIndexOf("\nCheck:\n"));
    assert.equal(end.includes(`\n${EVERY_PART_THERE}\nTry them:`), true);
    assert.equal(run.stdout.endsWith(`\n  ${FIRST_TRY}\n`), true);
    assert.equal(FIRST_TRY, "tlst-eldamo-lookup gloss friend");
    const readme = fs.readFileSync(path.join(REPO_TOP, "README.md"), "utf8");
    const step = readme.slice(
      readme.indexOf("\n### 3. Say Friend and Enter\n"),
      readme.indexOf("\n### 4. Hear the Word Spoken\n"),
    );
    assert.match(step, /^\n### 3\. Say Friend and Enter\n/);
    assert.deepEqual(
      [...step.matchAll(/```bash\n([^`]*)```/g)].map(([, code]) => code),
      [`${FIRST_TRY}\n`],
    );
  });

  it("fetches the outside files that are missing, and those alone, once the answer is yes", async () => {
    const on = computer({ espeakNg: true, ffmpeg: RUBBERBAND });
    const fetch = servingFiles();
    const folder = folderKeeping(["lexicon.xml"]);
    const run = await install({ on, fetch, folder, answers: "y\n" });
    assert.match(run.stdout, /\n {2}2 of 3 files to fetch, \d+ bytes, into /);
    assert.deepEqual(fetch.requests, [
      "https://stand-in.example/voice.onnx",
      "https://stand-in.example/voice.onnx.json",
    ]);
    for (const name of EVERY_FILE)
      assert.equal(
        fs.readFileSync(path.join(folder, name), "utf8"),
        TEXTS[name],
      );
    assert.equal(run.code, 0);
  });

  it("fetches nothing when the answer is no, and its check counts the files missing, with exit code 1", async () => {
    const on = computer({ espeakNg: true, ffmpeg: RUBBERBAND });
    const fetch = servingFiles();
    const run = await install({
      on,
      fetch,
      folder: folderKeeping([]),
      answers: "n\n",
    });
    assert.deepEqual(fetch.requests, []);
    assert.match(
      run.stdout,
      /\n {2}missing {2}Eldamo's lexicon and the voices: 3 of 3 files missing\n/,
    );
    assert.equal(run.code, 1);
  });

  it("installs espeak-ng and ffmpeg with apt on Linux, once the answer is yes, when either is missing or ffmpeg lacks the rubberband filter", async () => {
    for (const has of [
      { espeakNg: false, ffmpeg: null },
      { espeakNg: true, ffmpeg: "no such filter here\n" },
    ]) {
      const on = computer({ ...has, programs: ["apt"] });
      const folder = folderKeeping(EVERY_FILE);
      const run = await install({ on, folder, answers: "y\n" });
      assert.match(
        run.stdout,
        /\nRun sudo apt update, then sudo apt install espeak-ng ffmpeg\? \[y\/N\] /,
      );
      assert.deepEqual(on.ran, [
        ["sudo", "apt", "update"],
        ["sudo", "apt", "install", "espeak-ng", "ffmpeg"],
      ]);
      assert.equal(run.code, 0);
    }
  });

  it("says ffmpeg lacks the filter, when it does", async () => {
    const on = computer({
      espeakNg: true,
      ffmpeg: "no such filter here\n",
      programs: ["apt"],
    });
    const run = await install({
      on,
      folder: folderKeeping(EVERY_FILE),
      answers: "n\n",
    });
    assert.match(
      run.stdout,
      /\n {2}missing {2}ffmpeg: without its rubberband filter\n/,
    );
    assert.deepEqual(on.ran, []);
    assert.equal(run.code, 1);
  });

  it("runs Homebrew's two commands in turn on macOS, the second over the links of an ffmpeg already there, and each after one that fails, naming each that fails", async () => {
    const installed = computer({ programs: ["brew"] });
    await install({
      on: installed,
      platform: "darwin",
      folder: folderKeeping(EVERY_FILE),
      answers: "y\n",
    });
    const commands = [
      ["brew", "install", "espeak-ng", "ffmpeg-full"],
      ["brew", "link", "--force", "--overwrite", "ffmpeg-full"],
    ];
    assert.deepEqual(installed.ran, commands);
    const on = computer({
      programs: ["brew"],
      failing: Object.fromEntries(
        commands.map((command) => [
          command.join(" "),
          "ended with exit code 1",
        ]),
      ),
    });
    const run = await install({
      on,
      platform: "darwin",
      folder: folderKeeping(EVERY_FILE),
      answers: "y\n",
    });
    assert.deepEqual(on.ran, commands);
    assert.equal(
      run.stderr,
      "brew install espeak-ng ffmpeg-full: ended with exit code 1\nbrew link --force --overwrite ffmpeg-full: ended with exit code 1\n",
    );
    assert.equal(run.code, 1);
  });

  it("runs apt's install on Linux after an update that fails, as one that cannot read one of the system's repositories does, naming the update", async () => {
    const on = computer({
      programs: ["apt"],
      failing: { "sudo apt update": "ended with exit code 100" },
    });
    const run = await install({
      on,
      folder: folderKeeping(EVERY_FILE),
      answers: "y\n",
    });
    assert.deepEqual(on.ran, [
      ["sudo", "apt", "update"],
      ["sudo", "apt", "install", "espeak-ng", "ffmpeg"],
    ]);
    assert.equal(run.stderr, "sudo apt update: ended with exit code 100\n");
    assert.equal(run.code, 0);
  });

  it("installs with Chocolatey on Windows only in a terminal run as administrator", async () => {
    const asAdministrator = computer({ programs: ["choco", "net"] });
    const run = await install({
      on: asAdministrator,
      platform: "win32",
      folder: folderKeeping(EVERY_FILE),
      answers: "y\n",
    });
    assert.deepEqual(asAdministrator.ran, [
      ["choco", "install", "espeak-ng", "ffmpeg"],
    ]);
    assert.equal(run.code, 0);
    const asUser = computer({ programs: ["choco"] });
    const refused = await install({
      on: asUser,
      platform: "win32",
      folder: folderKeeping(EVERY_FILE),
      answers: "y\n",
    });
    assert.match(
      refused.stdout,
      /\n {2}choco installs only in a terminal run as administrator: open one, and run tlst-install there\n/,
    );
    assert.deepEqual(asUser.ran, []);
    assert.doesNotMatch(refused.stdout, /\[y\/N\]/);
  });

  it("asks nothing and installs no program where the package manager is missing, or on a system it does not cover, and says what to do", async () => {
    for (const [platform, says] of [
      [
        "linux",
        "apt is not on this computer: install espeak-ng and ffmpeg, with its rubberband filter, with the system's own package manager",
      ],
      [
        "darwin",
        "brew is not on this computer: install Homebrew, as https://brew.sh says, and run tlst-install again",
      ],
      [
        "win32",
        "choco is not on this computer: install Chocolatey, as https://chocolatey.org/install says, and run tlst-install again",
      ],
      [
        "freebsd",
        "tlst-install installs no program on freebsd: install espeak-ng and ffmpeg, with its rubberband filter, with the system's own package manager",
      ],
    ]) {
      const on = computer();
      const run = await install({
        on,
        platform,
        folder: folderKeeping(EVERY_FILE),
        answers: "y\n",
      });
      assert.equal(run.stdout.includes(`\n  ${says}\n`), true, platform);
      assert.doesNotMatch(run.stdout, /\[y\/N\]/);
      assert.deepEqual(on.ran, []);
      assert.equal(run.code, 1);
    }
  });

  it("says that a program installed just now may be found only in a new terminal, when its check still misses it", async () => {
    const on = computer({ programs: ["apt"], installs: false });
    const run = await install({
      on,
      folder: folderKeeping(EVERY_FILE),
      answers: "y\n",
    });
    assert.deepEqual(on.ran, [
      ["sudo", "apt", "update"],
      ["sudo", "apt", "install", "espeak-ng", "ffmpeg"],
    ]);
    assert.match(
      run.stdout,
      /\n {2}missing {2}espeak-ng: not found\n {2}missing {2}ffmpeg: not found\n/,
    );
    assert.match(
      run.stdout,
      /may be found only in a new terminal: run tlst-install there/,
    );
    assert.equal(run.code, 1);
  });

  it("gives in its help the outside files' size and folder, how long a download may take, and the commands of the computer's system, and looks at nothing", async () => {
    const folder = folderKeeping([]);
    const lookedAt = {
      probe: (program) => {
        throw new Error(`the help ran ${program}`);
      },
      run: (program) => {
        throw new Error(`the help ran ${program}`);
      },
    };
    for (const [platform, says] of [
      [
        "linux",
        "installed with sudo apt update, then sudo apt install espeak-ng ffmpeg; on a computer without apt, the command installs neither, and says what to do instead.",
      ],
      [
        "darwin",
        "installed with brew install espeak-ng ffmpeg-full, then brew link --force --overwrite ffmpeg-full; on a computer without brew, the command installs neither, and says what to do instead.",
      ],
      [
        "win32",
        "installed with choco install espeak-ng ffmpeg, in a terminal run as administrator; on a computer without choco, the command installs neither, and says what to do instead.",
      ],
      ["freebsd", "since the command installs no program on freebsd."],
    ]) {
      const run = await install({
        args: ["--help"],
        on: lookedAt,
        platform,
        folder,
        limitMs: DOWNLOAD_LIMIT_MS,
      });
      assert.equal(run.code, 0);
      assert.equal(run.stdout.includes(`\n    ${folder},\n`), true);
      const help = run.stdout.replace(/\n +/g, " ");
      for (const words of [
        says.replace(/\n +/g, " "),
        "Eldamo's lexicon and the voices, 76 bytes,",
        "A download not complete within 30 minutes is stopped and counted as failed.",
      ])
        assert.equal(help.includes(words), true, `${platform}: ${words}`);
    }
  });

  it("refuses an argument, and an option it does not take, with exit code 1", async () => {
    const on = computer();
    const folder = folderKeeping([]);
    const extra = await install({ args: ["now"], on, folder });
    assert.equal(extra.code, 1);
    assert.match(extra.stderr, /too many arguments/);
    const option = await install({ args: ["--yes"], on, folder });
    assert.equal(option.code, 1);
    assert.match(option.stderr, /unknown option '--yes'/);
  });

  it("ends, when a part is missing, with the address on GitHub of the steps that install each part by hand, in the repository package.json names", async () => {
    const { repository } = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package.json"), "utf8"),
    );
    const repo = repository.url.replace(/^git\+/, "").replace(/\.git$/, "");
    assert.equal(
      INSTALL_MANUALLY,
      `${repo}/blob/main/docs/install-manually.md`,
    );
    assert.equal(
      fs.existsSync(path.join(REPO_TOP, "docs", "install-manually.md")),
      true,
    );
    const run = await install({ on: computer(), folder: folderKeeping([]) });
    assert.equal(run.stdout.endsWith(`\n${INSTALL_MANUALLY}\n`), true);
    assert.equal(run.stdout.includes(FIRST_TRY), false);
  });

  it("runs the commands that docs/install-manually.md gives for each system", () => {
    const doc = fs.readFileSync(
      path.join(REPO_TOP, "docs", "install-manually.md"),
      "utf8",
    );
    const from = doc.indexOf("\n## 2. Install espeak-ng and ffmpeg\n");
    assert.notEqual(from, -1);
    const next = doc.indexOf("\n## ", from + 1);
    const section = doc.slice(from, next < 0 ? undefined : next);
    const lines = new Set(
      [...section.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].flatMap(([, code]) =>
        code.split("\n"),
      ),
    );
    for (const { commands } of Object.values(PROGRAM_INSTALLS))
      for (const command of commands)
        assert.equal(lines.has(command.join(" ")), true, command.join(" "));
  });
});
