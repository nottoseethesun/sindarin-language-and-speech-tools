/**
 * Tests that every command line this repo runs answers `--help`, and `-h`,
 * as the repo's CLAUDE.md asks: its options, then examples of its common
 * uses, then its exit codes.
 * @module test/command-line-help.test
 *
 * The checks are crypto-price-fetchers' (`crypto-price-fetchers/lib/command-line-help`),
 * the owner's repo of code his projects share, so every repo holds its help
 * to the same rule. Each command line runs in a child process, from the
 * repo's top folder, with no way to the owner's keys; a help is printed
 * before any file is read. `commandLines` lists the three tools, the
 * installer of what they need beside the package, the builder of a
 * listening page and the command that prints the README, in
 * `bin/end-user/`, the script npm runs
 * after it installs the package, `bin/after-install.js`, and the bins of
 * crypto-price-fetchers the npm targets run: `run-actionlint` and
 * `run-zizmor`, which the lint, `npm run audit:actionlint` and
 * `npm run audit:zizmor` run. A second test holds the list to the
 * repo, so a command line added later is held to the rule too, and a
 * third holds each example in the help of this repo's command lines to
 * the options its command line requires, so each runs as it is written.
 * A fourth runs each of the repo's command lines that takes a fixed
 * number of arguments with one more, which it must refuse before it reads
 * a file or runs a program.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  filesRunBy,
  filesUsingCommander,
  helpIntoClosedPipe,
  helpOf,
  helpProblems,
} from "crypto-price-fetchers/lib/command-line-help";
import { ownSettingsEnv } from "./helpers/own-settings.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/**
 * What a file of the repo holds, as JSON.
 *
 * @param {string} file - The file, from the repo's top
 * @returns {object} What it holds
 */
function jsonOf(file) {
  return JSON.parse(fs.readFileSync(path.join(REPO_TOP, file), "utf8"));
}

/**
 * crypto-price-fetchers' bins, by name, each with the file it runs, from
 * its package.json.
 *
 * @returns {Object<string, string>} The bins
 */
function dependencyBins() {
  const { bin } = jsonOf("node_modules/crypto-price-fetchers/package.json");
  return Object.fromEntries(
    Object.entries(bin).map(([name, file]) => [
      name,
      `node_modules/crypto-price-fetchers/${file}`,
    ]),
  );
}

/**
 * The repo's own command lines, in `bin/end-user/`: the file each runs and
 * the subcommand, if any, whose help is asked for. Each runs with an
 * owner's `config.json` that holds no settings, in place of the owner's
 * own, which two of them would read (`test/helpers/own-settings.js`).
 *
 * @returns {{file: string, command: string[], env: Object<string, string>}[]} The command lines
 */
function ownCommandLines() {
  const env = ownSettingsEnv();
  return [
    { file: "bin/end-user/tlst-eldamo-lookup.js", command: [] },
    { file: "bin/end-user/tlst-text-sounds.js", command: [] },
    { file: "bin/end-user/tlst-spoken-reading.js", command: [] },
    { file: "bin/end-user/tlst-listening-page.js", command: [] },
    { file: "bin/end-user/tlst-install.js", command: [] },
    {
      file: "bin/end-user/tlst-tolkien-language-and-speech-tools.js",
      command: [],
    },
    { file: "bin/after-install.js", command: [] },
  ].map((commandLine) => ({ ...commandLine, env }));
}

/**
 * Every command line: the repo's own, and the bins of
 * crypto-price-fetchers the npm targets run, each run the same way.
 *
 * @returns {{file: string, command: string[], env: Object<string, string>}[]} The command lines
 */
function commandLines() {
  const bins = dependencyBins();
  const env = ownSettingsEnv();
  return [
    ...ownCommandLines(),
    { file: bins["run-actionlint"], command: [], env },
    { file: bins["run-zizmor"], command: [], env },
  ];
}

/**
 * The modules that declare a command for a command line run from another
 * file, by the file node runs.
 */
const COMMAND_MODULES = Object.freeze({
  "lib/install.js": "bin/end-user/tlst-install.js",
});

/**
 * The options a file of the repo declares as required, with commander's
 * `requiredOption`.
 *
 * @param {string} file - The file, from the repo's top
 * @returns {string[]} The long name of each, such as `--out`
 */
function requiredOptionsOf(file) {
  const source = fs.readFileSync(path.join(REPO_TOP, file), "utf8");
  return [...source.matchAll(/\.requiredOption\(\s*"(--[\w-]+)/g)].map(
    (match) => match[1],
  );
}

describe("every command line's help", () => {
  for (const commandLine of commandLines()) {
    const name = [commandLine.file, ...commandLine.command].join(" ");
    it(`${name} answers --help with its options, examples of its uses and its exit codes, and -h with the same`, () => {
      const help = helpOf(REPO_TOP, commandLine, "--help");
      assert.deepEqual(helpProblems(help), []);
      assert.deepEqual(helpOf(REPO_TOP, commandLine, "-h"), help);
    });
  }
});

describe("every command line's help into a closed pipe", () => {
  for (const commandLine of commandLines()) {
    const name = [commandLine.file, ...commandLine.command].join(" ");
    it(`${name} ends quietly, with exit code 0, when the program reading its help has closed the pipe`, async () => {
      assert.deepEqual(await helpIntoClosedPipe(REPO_TOP, commandLine), {
        status: 0,
        stderr: "",
      });
    });
  }
});

describe("the list of command lines", () => {
  it("holds every file an npm target runs, every bin it runs, and every file that declares a command with commander", () => {
    const listed = new Set(commandLines().map(({ file }) => file));
    for (const file of filesRunBy(REPO_TOP, "."))
      assert.ok(listed.has(path.posix.normalize(file)), `${file} is listed`);
    const bins = dependencyBins();
    for (const script of Object.values(jsonOf("package.json").scripts)) {
      for (const command of script.split("&&")) {
        const name = command.trim().split(" ")[0];
        const bin = Object.hasOwn(bins, name) ? bins[name] : undefined;
        assert.ok(bin === undefined || listed.has(bin), `${name} is listed`);
      }
    }
    for (const file of filesUsingCommander(REPO_TOP))
      assert.ok(
        listed.has(file) || listed.has(COMMAND_MODULES[file]),
        `${file} declares a command; list its command line`,
      );
  });
});

describe("the examples in the help of this repo's command lines", () => {
  const declaredIn = Object.fromEntries(
    Object.entries(COMMAND_MODULES).map(([module, file]) => [file, module]),
  );
  for (const commandLine of ownCommandLines()) {
    it(`${commandLine.file} gives in each example every option it requires, so each runs as it is written`, () => {
      const required = [
        ...requiredOptionsOf(commandLine.file),
        ...(Object.hasOwn(declaredIn, commandLine.file)
          ? requiredOptionsOf(declaredIn[commandLine.file])
          : []),
      ];
      const examples = helpOf(REPO_TOP, commandLine, "--help")
        .stdout.split("\n")
        .filter((line) => /^\s+\$ /.test(line))
        .map((line) => line.trim());
      assert.ok(examples.length > 0, "the help gives examples");
      for (const example of examples) {
        const words = example.split(/\s+/);
        for (const option of required)
          assert.ok(words.includes(option), `"${example}" lacks ${option}`);
      }
    });
  }
});

/**
 * The arguments of each of the repo's command lines that takes a fixed
 * number of them, all it needs to run, laid out for a temp folder: the
 * text the sounds tool reads, the folder the page builder and the reading
 * tool write into, and programs that are not there, so that no reading
 * runs espeak-ng or ffmpeg.
 *
 * @param {string} folder - The temp folder
 * @returns {[string, string[]][]} Each command line's file and arguments
 */
function argumentsTaken(folder) {
  const text = path.join(folder, "ithil.txt");
  fs.writeFileSync(text, "Ithil\n");
  const example = "assets/sindarin/caption";
  const out = path.join(folder, "out");
  const nowhere = path.join(folder, "no-such-program");
  return [
    ["bin/end-user/tlst-text-sounds.js", [text]],
    [
      "bin/end-user/tlst-spoken-reading.js",
      [
        ...["--figures", `${example}.reading.json`],
        ...["--gloss", `${example}.gloss.json`],
        ...["--exceptions", `${example}.names.json`],
        ...["--out", path.join(out, "reading.mp3")],
        ...["--espeak-ng", nowhere, "--ffmpeg", nowhere],
      ],
    ],
    [
      "bin/end-user/tlst-listening-page.js",
      [
        ...["--page", `${example}.page.json`],
        ...["--gloss", `${example}.gloss.json`],
        ...["--reading", `${example}.reading.mp3`],
        ...["--out", out],
      ],
    ],
    ["bin/end-user/tlst-tolkien-language-and-speech-tools.js", []],
  ];
}

describe("this repo's command lines, given an argument they do not take", () => {
  it("each refuses it, with exit code 1, before it reads a file or runs a program", () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "tlst-arguments-"));
    try {
      for (const [file, args] of argumentsTaken(folder)) {
        const run = spawnSync(process.execPath, [file, ...args, "extra"], {
          cwd: REPO_TOP,
          env: { ...process.env, ...ownSettingsEnv() },
          encoding: "utf8",
        });
        assert.equal(run.status, 1, file);
        assert.match(run.stderr, /^error: too many arguments\./, file);
        assert.equal(run.stdout, "", file);
        assert.equal(fs.existsSync(path.join(folder, "out")), false, file);
      }
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });
});
