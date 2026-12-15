/**
 * Tests of how tolkien-language-and-speech-tools installs its
 * dependencies: crypto-price-fetchers from npm, as a development package
 * alone, as every other package, and none from git or a url, which npm 12 refuses; which install scripts
 * run; which packages the tools run on; and the repo's licence, named
 * alike wherever it is named.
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
  it("is a development package alone, installed from npm by a range of its versions from 2.2.0, the first that gives the steps of a system test in LXD", () => {
    const { dependencies, devDependencies } = manifest();
    assert.equal(Object.hasOwn(dependencies, "crypto-price-fetchers"), false);
    const range = /^\^2\.(\d+)\.\d+$/.exec(
      devDependencies["crypto-price-fetchers"],
    );
    assert.ok(range !== null && Number(range[1]) >= 2, "a range from 2.2.0");
    assert.ok(import.meta.resolve("crypto-price-fetchers/lib/lxd-system-test"));
  });
});

describe("the dependencies", () => {
  it("each come from the npm registry, by a range of versions, and none from git or a url, which npm 12 refuses to install", () => {
    const named = manifest();
    for (const group of ["dependencies", "devDependencies"]) {
      for (const [name, spec] of Object.entries(named[group])) {
        assert.doesNotMatch(
          spec,
          /^(github:|gitlab:|bitbucket:|git\+|git:|git@|https?:|file:)|^[\w.-]+\/[\w.-]+/,
          `${group} → ${name} is ${spec}`,
        );
      }
    }
    const lock = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package-lock.json"), "utf8"),
    );
    for (const [where, entry] of Object.entries(lock.packages)) {
      if (where === "" || entry.resolved === undefined) continue;
      assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//, where);
    }
  });

  it("run no install script that allowScripts does not allow, and onnxruntime-node's, which fetches only the files of graphics cards, is refused", () => {
    assert.deepEqual(manifest().allowScripts, { "onnxruntime-node": false });
  });
});

describe("the tools' packages", () => {
  it("are dependencies, since the tools are what the project is for, and the gate's packages are devDependencies", () => {
    const { dependencies, devDependencies } = manifest();
    assert.deepEqual(Object.keys(dependencies).sort(), [
      "ajv",
      "commander",
      "onnxruntime-node",
    ]);
    assert.ok(Object.hasOwn(devDependencies, "eslint"));
    assert.ok(Object.hasOwn(devDependencies, "crypto-price-fetchers"));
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
