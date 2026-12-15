/**
 * Tests of the message the package's install ends with: `lib/after-install.js`
 * and `bin/after-install.js`, which npm runs after it installs the package.
 * @module test/after-install.test
 *
 * The message is written to a file in a temp folder in place of the
 * terminal, so no test writes to the terminal it runs in. The command line
 * runs with no global install named in its environment, as at `npm ci` in a
 * clone of the repo.
 */

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  STEPS_LEFT,
  tellOfTheStepsLeft,
  terminalOf,
} from "../lib/after-install.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The temp folders the tests write in. */
const FOLDERS = [];

after(() => {
  for (const folder of FOLDERS)
    fs.rmSync(folder, { recursive: true, force: true });
});

/**
 * An empty file in a temp folder of its own, in place of the terminal.
 *
 * @returns {string} Its path
 */
function standInTerminal() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "after-install-"));
  FOLDERS.push(folder);
  const terminal = path.join(folder, "tty");
  fs.writeFileSync(terminal, "");
  return terminal;
}

describe("the message the install ends with", () => {
  it("is written to the terminal when npm installs the package globally", () => {
    const terminal = standInTerminal();
    assert.equal(
      tellOfTheStepsLeft({ npm_config_global: "true" }, terminal),
      true,
    );
    assert.equal(fs.readFileSync(terminal, "utf8"), `\n${STEPS_LEFT}\n\n`);
  });

  it("is left out at any other install: in a project that installs the package, and at npm ci in a clone of the repo", () => {
    const terminal = standInTerminal();
    for (const env of [{}, { npm_config_global: "false" }])
      assert.equal(tellOfTheStepsLeft(env, terminal), false);
    assert.equal(fs.readFileSync(terminal, "utf8"), "");
  });

  it("is left out, with nothing thrown, when there is no terminal to write to, as in CI", () => {
    const missing = path.join(path.dirname(standInTerminal()), "none", "tty");
    assert.equal(
      tellOfTheStepsLeft({ npm_config_global: "true" }, missing),
      false,
    );
  });

  it("goes to /dev/tty on Linux and macOS, and to the console on Windows", () => {
    assert.equal(terminalOf("linux"), "/dev/tty");
    assert.equal(terminalOf("darwin"), "/dev/tty");
    assert.equal(terminalOf("win32"), "\\\\.\\CONOUT$");
  });

  it("names tlst-install, a command of the package, which installs what is left", () => {
    assert.equal(
      STEPS_LEFT,
      "More components are required to be installed.  Run `tlst-install` to install them.",
    );
    const { bin } = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package.json"), "utf8"),
    );
    assert.equal(bin["tlst-install"], "bin/end-user/tlst-install.js");
  });
});

describe("the script npm runs after it installs the package", () => {
  it("is the package's postinstall, a file the package ships", () => {
    const named = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package.json"), "utf8"),
    );
    assert.equal(named.scripts.postinstall, "node bin/after-install.js");
    assert.ok(named.files.includes("bin/after-install.js"));
  });

  it("ends with exit code 0 and prints nothing at an install that is not global, such as npm ci in a clone of the repo", () => {
    const env = { ...process.env };
    delete env.npm_config_global;
    const run = spawnSync(process.execPath, ["bin/after-install.js"], {
      cwd: REPO_TOP,
      env,
      encoding: "utf8",
    });
    assert.deepEqual(
      { status: run.status, stdout: run.stdout, stderr: run.stderr },
      { status: 0, stdout: "", stderr: "" },
    );
  });
});
