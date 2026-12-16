/**
 * Tests of the functions with which the installer, `lib/install.js`,
 * looks at and runs a program: `probeProgram` and `runInTerminal`, run on
 * Node itself, the one program the tests of the installer run.
 * @module test/install-programs.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { probeProgram, runInTerminal } from "../lib/install.js";

describe("the programs the installer runs", () => {
  it("are looked at with what they print kept, and a program that is not there gives no exit code", () => {
    assert.deepEqual(probeProgram(process.execPath, ["--version"]), {
      status: 0,
      stdout: `${process.version}\n`,
    });
    assert.deepEqual(probeProgram("tlst-no-such-program", ["--version"]), {
      status: null,
      stdout: "",
    });
  });

  it("are run in the terminal, and say what went wrong: an exit code other than 0, a signal or a program that is not there", () => {
    assert.equal(runInTerminal(process.execPath, ["--eval", ""]), undefined);
    assert.equal(
      runInTerminal(process.execPath, ["--eval", "process.exit(3)"]),
      "ended with exit code 3",
    );
    assert.equal(
      runInTerminal(process.execPath, [
        "--eval",
        "process.kill(process.pid, 'SIGTERM')",
      ]),
      "stopped by SIGTERM",
    );
    assert.match(runInTerminal("tlst-no-such-program", []), /ENOENT/);
  });
});
