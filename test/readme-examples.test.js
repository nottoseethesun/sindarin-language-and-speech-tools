/**
 * Tests of the README's examples of the package's use from a program, in
 * its "Run Programmatically": each example imports only modules the
 * package's `exports` names, and only names those modules export, and each
 * that needs no outside program and no download runs as it would in a
 * project that installed the package.
 * @module test/readme-examples.test
 *
 * An example runs as a file of its own in a temp folder whose
 * `node_modules` holds the repo under the package's name, so that Node
 * finds the package as it finds one npm installed: through its `exports`.
 * It reads an owner's `config.json` of the test's own
 * (`test/helpers/own-settings.js`), and the outside sources from a folder
 * of the user's data of the test's own, which holds the sample of
 * Eldamo's file as the lexicon. The example that speaks a gloss runs
 * espeak-ng, a voice and ffmpeg, so only its imports are checked.
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  entriesWith,
  glossMatches,
  lineOf,
  readEntries,
} from "../lib/eldamo-lookup.js";
import { TOOLS_FOLDER } from "../lib/home-folders.js";
import { languageOf, readShippedSettings } from "../lib/languages.js";
import { OUTSIDE_FILES, OUTSIDE_FOLDER } from "../lib/outside-sources.js";
import { ownSettingsEnv } from "./helpers/own-settings.js";
import { readmeExamples } from "./helpers/readme-examples.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The package's name, by which the examples import it. */
const PACKAGE = "tolkien-language-and-speech-tools";

/** The sample of Eldamo's file. */
const SAMPLE = path.join(REPO_TOP, "test/fixtures/eldamo-sample.xml");

/**
 * The imports of an example's code that take names, each with the names
 * it takes.
 *
 * @param {string} code - The code
 * @returns {{from: string, names: string[]}[]} Each import: where it imports from, and the names it takes, as the module exports them
 */
function importsOf(code) {
  return [...code.matchAll(/^import \{([^}]*)\} from "([^"]+)";$/gm)].map(
    ([, names, from]) => ({
      from,
      names: names
        .split(",")
        .map((name) => name.trim().split(/\s+as\s+/)[0])
        .filter((name) => name !== ""),
    }),
  );
}

/**
 * Runs an example as a project that installed the package runs it.
 *
 * @param {string} code - The example's code
 * @param {string} folder - A temp folder of the example's own, which it runs in
 * @returns {{status: number, stdout: string, stderr: string}} How it ended and what it printed
 */
function runExample(code, folder) {
  fs.mkdirSync(path.join(folder, "node_modules"));
  fs.symlinkSync(REPO_TOP, path.join(folder, "node_modules", PACKAGE), "dir");
  fs.writeFileSync(path.join(folder, "example.mjs"), code);
  return spawnSync(process.execPath, ["example.mjs"], {
    cwd: folder,
    encoding: "utf8",
    env: {
      ...process.env,
      ...ownSettingsEnv(),
      XDG_DATA_HOME: path.join(folder, "data"),
    },
  });
}

describe("the README's examples of the package's use from a program", () => {
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "readme-examples-"));
  });

  after(() => fs.rmSync(folder, { recursive: true }));

  /**
   * A temp folder of an example's own.
   *
   * @param {string} name - The folder's name
   * @returns {string} Its path
   */
  function folderOf(name) {
    const own = path.join(folder, name);
    fs.mkdirSync(own);
    return own;
  }

  it("give each use a program of its own, which imports the package by its name, and nothing but Node's own modules beside it", () => {
    const found = readmeExamples();
    assert.deepEqual(
      [...found.keys()],
      [
        "Look Words Up",
        "Write a Text's Sounds",
        "Speak a Gloss",
        "Build a Listening Page",
      ],
    );
    for (const [heading, code] of found) {
      const from = [...code.matchAll(/\bfrom "([^"]+)"/g)].map(
        (match) => match[1],
      );
      assert.ok(
        from.some((one) => one.startsWith(`${PACKAGE}/`)),
        `${heading} imports nothing from the package`,
      );
      for (const one of from)
        assert.ok(
          one.startsWith(`${PACKAGE}/`) || one.startsWith("node:"),
          `${heading} imports ${one}`,
        );
    }
  });

  it("import only modules the package's exports name, and only names each module exports", async () => {
    const { exports } = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package.json"), "utf8"),
    );
    for (const [heading, code] of readmeExamples()) {
      for (const { from, names } of importsOf(code)) {
        if (from.startsWith("node:")) continue;
        const name = `.${from.slice(PACKAGE.length)}`;
        assert.ok(Object.hasOwn(exports, name), `${heading}: ${from}`);
        const imported = await import(from);
        for (const one of names)
          assert.ok(Object.hasOwn(imported, one), `${heading}: ${one}`);
      }
    }
  });

  it("write a text as its sounds", () => {
    const run = runExample(
      readmeExamples().get("Write a Text's Sounds"),
      folderOf("sounds"),
    );
    assert.equal(run.stderr, "");
    assert.equal(run.stdout, "ˈi.θil\n");
    assert.equal(run.status, 0);
  });

  it("look words up in the lexicon kept where the fetch keeps it, here the sample of Eldamo's file", () => {
    const own = folderOf("lookup");
    const kept = path.join(own, "data", TOOLS_FOLDER, OUTSIDE_FOLDER);
    fs.mkdirSync(kept, { recursive: true });
    fs.copyFileSync(SAMPLE, path.join(kept, OUTSIDE_FILES.lexicon.name));
    const sindarin = languageOf(readShippedSettings(), "sindarin");
    const entries = readEntries(
      SAMPLE,
      sindarin.stages.map((stage) => stage.code),
    );
    const lines = entriesWith(entries, glossMatches, "moon").map(lineOf);
    assert.ok(lines.some((line) => line.includes("Ithil")));
    const run = runExample(readmeExamples().get("Look Words Up"), own);
    assert.equal(run.stderr, "");
    assert.equal(run.stdout, `${lines.join("\n")}\n`);
    assert.equal(run.status, 0);
  });

  it("build a listening page from the files of the Sindarin worked example", () => {
    const own = folderOf("page");
    for (const name of [
      "caption.page.json",
      "caption.gloss.json",
      "caption.reading.mp3",
    ])
      fs.copyFileSync(
        path.join(REPO_TOP, "assets/sindarin", name),
        path.join(own, name),
      );
    const run = runExample(readmeExamples().get("Build a Listening Page"), own);
    assert.equal(run.stderr, "");
    assert.equal(run.status, 0);
    const written = run.stdout.trimEnd().split("\n");
    assert.equal(written[0], "index.html");
    for (const name of written)
      assert.ok(fs.existsSync(path.join(own, "listening-page", name)), name);
  });
});
