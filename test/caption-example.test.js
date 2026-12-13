/**
 * Tests that hold the files of the worked example to each other: the
 * caption of a README banner in Sindarin, in `assets/sindarin/`. The
 * record of its words covers the sentences of its gloss, and its reading
 * is an audio file.
 * @module test/caption-example.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The folder of the worked example. */
const EXAMPLE = fileURLToPath(new URL("../assets/sindarin/", import.meta.url));

/** A word of a Sindarin sentence, with the apostrophe of a lost g. */
const SINDARIN_WORD = /['’]?\p{L}+/gu;

/**
 * A file of the worked example, read as JSON.
 *
 * @param {string} name - The file's name
 * @returns {object} What the file holds
 */
function exampleFile(name) {
  return JSON.parse(fs.readFileSync(path.join(EXAMPLE, name), "utf8"));
}

/**
 * The words of a list, in lower case, each once, in alphabetical order.
 *
 * @param {string[]} words - The words
 * @returns {string[]} The different words
 */
function differentWords(words) {
  return [...new Set(words.map((word) => word.toLowerCase()))].sort();
}

describe("the worked example", () => {
  it("has each word of its Sindarin sentences in the word record, which holds no other", () => {
    const sentences = exampleFile("caption.gloss.json").sentences.map(
      (sentence) => sentence.sindarin,
    );
    assert.equal(sentences.length, 6);
    assert.deepEqual(
      differentWords(
        exampleFile("caption.words.json").words.map((w) => w.form),
      ),
      differentWords(sentences.join(" ").match(SINDARIN_WORD)),
    );
  });

  it("gives each sentence a literal reading and the English it renders", () => {
    for (const sentence of exampleFile("caption.gloss.json").sentences) {
      assert.ok(sentence.literal.length > 0, sentence.sindarin);
      assert.ok(sentence.english.length > 0, sentence.sindarin);
    }
  });

  it("keeps its reading as an MP3 file", () => {
    const reading = fs.readFileSync(path.join(EXAMPLE, "caption.reading.mp3"));
    assert.ok(reading.length > 100_000, "the audio file holds a reading");
  });
});
