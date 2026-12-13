/**
 * Tests that hold the files of each worked example to each other: the
 * caption of a README banner in Sindarin, in `assets/sindarin/`, and the
 * caption of this repo's own banner in Quenya, in `assets/quenya/`. The
 * record of an example's words covers the sentences of its gloss, its
 * names are words of those sentences, and its reading is an audio file.
 * @module test/caption-example.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The folder of the worked examples. */
const ASSETS = fileURLToPath(new URL("../assets/", import.meta.url));

/** A word of a sentence, with the apostrophe of a lost g in Sindarin. */
const WORD = /['’]?\p{L}+/gu;

/** What stands in round brackets: a name or a reference kept as it is written elsewhere. */
const IN_BRACKETS = /\([^()]*\)/g;

/** Each worked example: its folder, the key of its language, and how many sentences it has. */
const EXAMPLES = Object.freeze([
  { folder: "sindarin", language: "sindarin", sentences: 6 },
  { folder: "quenya", language: "quenya", sentences: 9 },
]);

/**
 * A file of a worked example, read as JSON.
 *
 * @param {string} folder - The example's folder
 * @param {string} name - The file's name
 * @returns {object} What the file holds
 */
function exampleFile(folder, name) {
  return JSON.parse(fs.readFileSync(path.join(ASSETS, folder, name), "utf8"));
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

for (const { folder, language, sentences: count } of EXAMPLES) {
  describe(`the worked example in assets/${folder}/`, () => {
    /**
     * The example's sentences in its language, without what stands in
     * round brackets.
     *
     * @returns {string[]} The sentences
     */
    function sentences() {
      return exampleFile(folder, "caption.gloss.json").sentences.map(
        (sentence) => sentence[language].replace(IN_BRACKETS, ""),
      );
    }

    it("has each word of its sentences, outside their brackets, in the word record, which holds no other", () => {
      assert.equal(sentences().length, count);
      assert.deepEqual(
        differentWords(
          exampleFile(folder, "caption.words.json").words.map((w) => w.form),
        ),
        differentWords(sentences().join(" ").match(WORD)),
      );
    });

    it("gives each sentence a literal reading and the English it renders", () => {
      for (const sentence of exampleFile(folder, "caption.gloss.json")
        .sentences) {
        assert.ok(sentence.literal.length > 0, sentence[language]);
        assert.ok(sentence.english.length > 0, sentence[language]);
      }
    });

    it("gives the sounds of names alone that its sentences have", () => {
      const words = differentWords(sentences().join(" ").match(WORD));
      for (const name of Object.keys(exampleFile(folder, "caption.names.json")))
        assert.equal(words.includes(name), true, `${name} is in a sentence`);
    });

    it("keeps its reading as an MP3 file", () => {
      const reading = fs.readFileSync(
        path.join(ASSETS, folder, "caption.reading.mp3"),
      );
      assert.ok(reading.length > 100_000, "the audio file holds a reading");
    });
  });
}
