/**
 * Tests of `lib/closed-output.js`, which ends a command line quietly when
 * the program reading its output closes the pipe.
 * @module test/closed-output.test
 *
 * Each test writes a small command line into a temp folder and runs it
 * with crypto-price-fetchers' `helpIntoClosedPipe`, a development package
 * of this repo's: the command line's entry point calls
 * `endQuietlyWhenOutputCloses`, then writes its help in two writes, as
 * commander writes a help and the text added after it.
 */

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { helpIntoClosedPipe } from "crypto-price-fetchers/lib/command-line-help";

/** The temp folders the tests write their command lines into. */
const FOLDERS = [];

after(() => {
  for (const folder of FOLDERS)
    fs.rmSync(folder, { recursive: true, force: true });
});

/** The url of the helper tested. */
const HELPER = new URL("../lib/closed-output.js", import.meta.url).href;

/**
 * Writes a command line that calls the helper, prints a help in two writes
 * and sets its exit code, into a temp folder of its own.
 *
 * @param {number} [exitCode=0] - The exit code it sets after writing
 * @returns {string} The temp folder, which holds it as cli.mjs
 */
function commandLine(exitCode = 0) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "closed-output-"));
  FOLDERS.push(folder);
  const lines = [
    `import { endQuietlyWhenOutputCloses } from ${JSON.stringify(HELPER)};`,
    "endQuietlyWhenOutputCloses();",
    'process.stdout.write("Usage: cli [options]\\n");',
    'process.stdout.write("Examples:\\n  $ cli --help\\n");',
    `process.exitCode = ${exitCode};`,
  ];
  fs.writeFileSync(path.join(folder, "cli.mjs"), lines.join("\n"));
  return folder;
}

describe("endQuietlyWhenOutputCloses", () => {
  it("ends a command line with exit code 0, writing nothing to stderr, when its output's reader has closed the pipe", async () => {
    assert.deepEqual(
      await helpIntoClosedPipe(commandLine(), { file: "cli.mjs", command: [] }),
      { status: 0, stderr: "" },
    );
  });

  it("keeps the exit code the run set before the pipe closed", async () => {
    const run = await helpIntoClosedPipe(commandLine(3), {
      file: "cli.mjs",
      command: [],
    });
    assert.equal(run.status, 3);
    assert.equal(run.stderr, "");
  });
});
