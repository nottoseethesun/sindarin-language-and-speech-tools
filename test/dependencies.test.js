/**
 * Tests of how tolkien-language-and-speech-tools installs
 * crypto-price-fetchers: from GitHub, following its main branch or its
 * latest release, with the versions tool, `npm run github-project-deps`,
 * that switches between the two; of which packages the tools run on; and
 * of the repo's licence, named alike wherever it is named.
 * @module test/dependencies.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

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

describe("crypto-price-fetchers", () => {
  it("is installed from GitHub, following its main branch or its latest release", () => {
    assert.match(
      manifest().dependencies["crypto-price-fetchers"],
      /^github:nottoseethesun\/crypto-price-fetchers#(main|semver:\*)$/,
    );
  });

  it("gives the versions tool that npm run github-project-deps runs", () => {
    assert.equal(
      manifest().scripts["github-project-deps"],
      "github-project-deps",
    );
    const store = fileURLToPath(
      import.meta.resolve("crypto-price-fetchers/api-key-store"),
    );
    const packageTop = path.join(path.dirname(store), "..");
    assert.ok(
      fs.existsSync(path.join(packageTop, "bin", "github-project-deps.js")),
    );
  });
});

describe("the tools' packages", () => {
  it("are dependencies, since the tools are what the project is for, and the gate's packages are devDependencies", () => {
    const { dependencies, devDependencies } = manifest();
    assert.deepEqual(Object.keys(dependencies).sort(), [
      "commander",
      "crypto-price-fetchers",
      "onnxruntime-node",
    ]);
    assert.ok(Object.hasOwn(devDependencies, "eslint"));
  });
});

describe("the repo's licence", () => {
  it("is the Apache License, version 2.0, in package.json, in the lockfile's entry for the package, in the README and in LICENSE, which names the repo's contributors", () => {
    assert.equal(manifest().license, "Apache-2.0");
    const lock = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package-lock.json"), "utf8"),
    );
    assert.equal(lock.packages[""].license, "Apache-2.0");
    const readme = fs.readFileSync(path.join(REPO_TOP, "README.md"), "utf8");
    assert.match(
      readme,
      /\nLicensed under the Apache License, Version 2\.0\. See \[LICENSE\]\(LICENSE\)/,
    );
    const licence = fs.readFileSync(path.join(REPO_TOP, "LICENSE"), "utf8");
    assert.match(
      licence,
      /^\s*Apache License\n\s*Version 2\.0, January 2004\n/,
    );
    assert.equal(
      licence.includes(`Copyright 2026 ${manifest().name} Contributors`),
      true,
    );
  });
});
