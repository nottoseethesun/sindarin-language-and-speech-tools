/**
 * The tests of the known bugs, each declared with `knownBug`
 * (`test/helpers/known-bug.js`), so that it passes while its bug is there.
 * The fix of a bug makes its test fail: the test is then declared with
 * `it`, in the same change, among the tests of the code it is about.
 * @module test/known-bugs.test
 */

import { describe } from "node:test";
import assert from "node:assert/strict";
import { spokenRuns } from "../lib/spoken-reading.js";
import { knownBug } from "./helpers/known-bug.js";

describe("known bugs", () => {
  knownBug(
    "a reading ends a run of words at a question mark and at an exclamation mark, and gives the mark to the voice, as at a comma or a full stop",
    () => {
      assert.deepEqual(spokenRuns("Ai! Yá i Eldar allumë firir?"), [
        { words: ["Ai"], mark: "!" },
        { words: ["Yá", "i", "Eldar", "allumë", "firir"], mark: "?" },
      ]);
    },
  );
});
