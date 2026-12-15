/**
 * Tests of the command named for the package,
 * `bin/end-user/tlst-tolkien-language-and-speech-tools.js`, whose
 * `--print-readme` prints the README.
 * @module test/tlst-tolkien-language-and-speech-tools.test
 *
 * Each run starts in a temp folder, so the README is the one beside the
 * command, two folders above it, wherever the command is run from.
 */

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The command line's start file. */
const COMMAND = path.join(
  REPO_TOP,
  "bin/end-user/tlst-tolkien-language-and-speech-tools.js",
);

/**
 * The repo's package.json.
 *
 * @returns {object} What it holds
 */
function manifest() {
  return JSON.parse(
    fs.readFileSync(path.join(REPO_TOP, "package.json"), "utf8"),
  );
}

/** The temp folders the runs start in. */
const FOLDERS = [];

after(() => {
  for (const folder of FOLDERS)
    fs.rmSync(folder, { recursive: true, force: true });
});

/**
 * Runs the command, from a temp folder of its own.
 *
 * @param {string[]} args - Its arguments
 * @returns {{status: number, stdout: string, stderr: string}} How it ended, and what it printed
 */
function run(args) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "print-readme-"));
  FOLDERS.push(folder);
  const ran = spawnSync(process.execPath, [COMMAND, ...args], {
    cwd: folder,
    encoding: "utf8",
  });
  return { status: ran.status, stdout: ran.stdout, stderr: ran.stderr };
}

describe("tlst-tolkien-language-and-speech-tools", () => {
  it("prints the README that ships with the package with --print-readme, wherever it is run from", () => {
    const readme = fs.readFileSync(path.join(REPO_TOP, "README.md"), "utf8");
    assert.deepEqual(run(["--print-readme"]), {
      status: 0,
      stdout: readme,
      stderr: "",
    });
  });

  it("lists in its help every command the package gives, as the bin field of package.json names them", () => {
    const { stdout } = run(["--help"]);
    const start = stdout.indexOf("The package's commands");
    assert.ok(start > 0, "the help has the list of commands");
    const section = stdout.slice(start, stdout.indexOf("\n\n", start));
    const listed = [...section.matchAll(/^ {2}(\S+) {2,}\S/gm)].map(
      (match) => match[1],
    );
    assert.deepEqual(listed.sort(), Object.keys(manifest().bin).sort());
  });

  it("says in its help how to read the User Manual, the README, on this computer, a screen at a time on Linux and macOS and on Windows, and names its file, the one --print-readme prints", () => {
    const { stdout } = run(["--help"]);
    assert.ok(stdout.includes("\nThe User Manual is the README, in Markdown."));
    assert.ok(stdout.includes(`\n  ${path.join(REPO_TOP, "README.md")}\n`));
    for (const pager of ["less", "more"])
      assert.ok(
        stdout.includes(
          `\n    $ tlst-tolkien-language-and-speech-tools --print-readme | ${pager}\n`,
        ),
        pager,
      );
  });

  it("gives in its help the addresses on GitHub of the README and of docs/, in the repository package.json names", () => {
    const repo = manifest()
      .repository.url.replace(/^git\+/, "")
      .replace(/\.git$/, "");
    const { stdout } = run(["--help"]);
    assert.ok(stdout.includes(`\n  README  ${repo}/blob/main/README.md\n`));
    assert.ok(stdout.includes(`\n  docs    ${repo}/tree/main/docs\n`));
    assert.ok(fs.statSync(path.join(REPO_TOP, "docs")).isDirectory());
  });

  it("prints its help when the option is left out", () => {
    const help = run(["--help"]);
    assert.equal(help.status, 0);
    assert.deepEqual(run([]), help);
  });

  it("ends with exit code 1 at an option it does not take", () => {
    const wrong = run(["--print-reedme"]);
    assert.equal(wrong.status, 1);
    assert.match(wrong.stderr, /unknown option '--print-reedme'/);
  });
});
