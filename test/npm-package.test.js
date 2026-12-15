/**
 * Tests of the package the repo publishes on npm: its fields, the commands
 * and the modules it gives, and the files it ships, which are those the
 * tools read and no others.
 * @module test/npm-package.test
 *
 * What ships is what `npm pack --dry-run` lists, read from the JSON it
 * prints: npm 12 prints an object of each package packed, by its name,
 * and npm 11 an array of them.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** The commands the package gives: one for each tool, the installer of what the tools need beside the package, and the one that prints the README. */
const COMMANDS = Object.freeze([
  "tlst-eldamo-lookup",
  "tlst-install",
  "tlst-listening-page",
  "tlst-spoken-reading",
  "tlst-text-sounds",
  "tlst-tolkien-language-and-speech-tools",
]);

/** The modules of `lib/` the package gives a program to import, by name. */
const MODULES = Object.freeze([
  "eldamo-lookup",
  "language-sounds",
  "languages",
  "listening-page",
  "outside-sources",
  "spelling-sounds",
  "spoken-reading",
]);

/**
 * The repo's top folder.
 *
 * @returns {string} Its path
 */
function repoTop() {
  return path.resolve(import.meta.dirname, "..");
}

/**
 * The repo's package.json.
 *
 * @returns {object} What it holds
 */
function manifest() {
  return JSON.parse(
    fs.readFileSync(path.join(repoTop(), "package.json"), "utf8"),
  );
}

/**
 * The paths of the files `npm pack --dry-run` lists for the package,
 * running none of its scripts.
 *
 * @returns {string[]} Each file's path, from the package's top folder
 */
function packedFiles() {
  const printed = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
      cwd: repoTop(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }),
  );
  const [packed] = Array.isArray(printed) ? printed : Object.values(printed);
  return packed.files.map((file) => file.path);
}

/**
 * The packages a file of JavaScript imports, by name: each import from a
 * package, but Node's own modules and the repo's own files.
 *
 * @param {string} text - The file's text
 * @returns {string[]} The packages, such as `ajv` or `@scope/name`
 */
function importedPackages(text) {
  const specifiers = [
    ...text.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)"([^"]+)"/g),
  ].map((match) => match[1]);
  return specifiers
    .filter((specifier) => !specifier.startsWith("."))
    .filter((specifier) => !specifier.startsWith("node:"))
    .filter((specifier) => !builtinModules.includes(specifier))
    .map((specifier) =>
      specifier
        .split("/")
        .slice(0, specifier.startsWith("@") ? 2 : 1)
        .join("/"),
    );
}

describe("the package on npm", () => {
  it("is public, named for the repo, which its repository field names on GitHub", () => {
    const named = manifest();
    assert.equal(named.name, "tolkien-language-and-speech-tools");
    assert.equal(Object.hasOwn(named, "private"), false);
    assert.deepEqual(named.repository, {
      type: "git",
      url: "git+https://github.com/nottoseethesun/tolkien-language-and-speech-tools.git",
    });
  });

  it("gives the six command lines as commands, each its start file in bin/end-user/, which git keeps executable and whose first line names Node", () => {
    const { bin } = manifest();
    assert.deepEqual(Object.keys(bin).sort(), COMMANDS);
    const modes = execFileSync("git", ["ls-files", "--stage", "bin/end-user"], {
      cwd: repoTop(),
      encoding: "utf8",
    });
    for (const command of COMMANDS) {
      const file = `bin/end-user/${command}.js`;
      assert.equal(bin[command], file);
      const text = fs.readFileSync(path.join(repoTop(), file), "utf8");
      assert.equal(text.split("\n")[0], "#!/usr/bin/env node", file);
      assert.ok(
        modes
          .split("\n")
          .some(
            (line) =>
              line.startsWith("100755 ") && line.endsWith(` 0\t${file}`),
          ),
        file,
      );
    }
  });

  it("ships the commands, the script npm runs after it installs the package, every module, the shipped defaults and the page the builder fills, and none of the tests, the docs, the workflows or the worked examples", () => {
    const files = packedFiles();
    const shipped = [
      ...COMMANDS.map((command) => `bin/end-user/${command}.js`),
      "bin/after-install.js",
      ...fs
        .readdirSync(path.join(repoTop(), "lib"))
        .map((name) => `lib/${name}`),
      "config-example.json",
      "assets/listening-page/index.html",
      "package.json",
      "README.md",
      "LICENSE",
    ];
    for (const file of shipped) assert.ok(files.includes(file), file);
    for (const kept of [
      "test/",
      "docs/",
      ".github/",
      "assets/sindarin/",
      "assets/quenya/",
      "assets/images/",
      "CLAUDE.md",
    ])
      assert.equal(
        files.some((file) => file.startsWith(kept)),
        false,
        `${kept} is not shipped`,
      );
  });
  it("gives a program seven modules of lib/ to import, each by its own name, and package.json, all from the files it ships: the package's name imports the repo's own module", async () => {
    const { exports } = manifest();
    assert.deepEqual(
      Object.keys(exports).sort(),
      [...MODULES.map((name) => `./${name}`), "./package.json"].sort(),
    );
    assert.equal(exports["./package.json"], "./package.json");
    const files = packedFiles();
    for (const name of MODULES) {
      const file = `lib/${name}.js`;
      assert.equal(exports[`./${name}`], `./${file}`);
      assert.ok(files.includes(file), file);
      assert.equal(
        await import(`tolkien-language-and-speech-tools/${name}`),
        await import(pathToFileURL(path.join(repoTop(), file)).href),
        name,
      );
    }
  });

  it("imports, in the code it ships, no package but those its dependencies name, since npm installs no development package for those who install it", () => {
    const { dependencies } = manifest();
    for (const file of packedFiles().filter((name) => name.endsWith(".js"))) {
      const text = fs.readFileSync(path.join(repoTop(), file), "utf8");
      for (const name of importedPackages(text))
        assert.ok(
          Object.hasOwn(dependencies, name),
          `${file} imports ${name}, which the dependencies do not name`,
        );
    }
  });

  it("finds the packages a file imports, and leaves out Node's modules and the repo's own files", () => {
    const text = [
      'import fs from "node:fs";',
      'import path from "path";',
      'import Ajv2020 from "ajv/dist/2020.js";',
      'import { x } from "@scope/name/sub";',
      'import { y } from "./own.js";',
      'const z = await import("crypto-price-fetchers/lib/settings-file");',
    ].join("\n");
    assert.deepEqual(importedPackages(text), [
      "ajv",
      "@scope/name",
      "crypto-price-fetchers",
    ]);
  });
});
