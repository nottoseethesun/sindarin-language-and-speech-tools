/**
 * The README's examples of the package's use from a program, which the
 * tests run: the code of each sub-section of its "Run Programmatically".
 * @module test/helpers/readme-examples
 *
 * `test/readme-examples.test.js` checks each example and runs those that
 * need no outside program and no download, and the system test of the
 * package runs one in a project that installed the package's archive.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * The README's examples of the package's use from a program: the code of
 * each sub-section of "Run Programmatically", by the sub-section's
 * heading.
 *
 * @returns {Map<string, string>} Each example's code, by its heading, in the README's order
 * @throws {import('node:assert').AssertionError} When the README has no "Run Programmatically", or one of its sub-sections has no example
 */
export function readmeExamples() {
  const text = fs.readFileSync(
    fileURLToPath(new URL("../../README.md", import.meta.url)),
    "utf8",
  );
  const start = text.indexOf("\n### Run Programmatically\n");
  assert.notEqual(start, -1, "The README has no Run Programmatically");
  const rest = text.slice(start + 1);
  const end = rest.search(/\n#{2,3} /);
  const section = end === -1 ? rest : rest.slice(0, end);
  const found = new Map();
  for (const part of section.split("\n#### ").slice(1)) {
    const heading = part.slice(0, part.indexOf("\n"));
    const code = /\n```js\n([\s\S]*?)\n```\n/.exec(part);
    assert.notEqual(code, null, `${heading} has no example`);
    found.set(heading, code[1]);
  }
  return found;
}
