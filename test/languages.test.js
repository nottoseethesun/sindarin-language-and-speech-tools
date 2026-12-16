/**
 * Tests of the languages the tools work in, as the repo's settings define
 * them: `lib/languages.js`, which reads the shipped defaults,
 * `config-example.json`, lays an owner's `config.json` over them, and
 * holds both to their schema. Each owner's file here is one the test
 * writes in a temp folder of its own: no test reads the owner's.
 * @module test/languages.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  commandLineSettings,
  languageOf,
  languagesHelp,
  readSettings,
  readShippedSettings,
} from "../lib/languages.js";

/** Sindarin, as the shipped defaults define it, with the figures of its reading. */
const SINDARIN = Object.freeze({
  name: "Sindarin",
  tag: "sjn",
  kind: "an Elvish language of J. R. R. Tolkien's",
  stages: [
    { code: "s", name: "Sindarin" },
    { code: "n", name: "Noldorin" },
    { code: "ns", name: "neo-Sindarin" },
  ],
  reading: {
    speaker: "benyw-gogledd-pro",
    noise: 0.7,
    pace: 1.15,
    length_noise: 0.9,
    silence_before_seconds: 0.25,
    silence_after_sentence_seconds: 0.6,
    peak: 0.89,
    rise: 0.2,
    rise_from: 0.5,
    rise_full_at: 0.75,
    mp3_kilobits: 96,
    mp3_samples_per_second: 44100,
  },
});

/** Quenya, as the shipped defaults define it, with the figures of its reading. */
const QUENYA = Object.freeze({
  name: "Quenya",
  tag: "qya",
  kind: "an Elvish language of J. R. R. Tolkien's",
  stages: [
    { code: "q", name: "Quenya" },
    { code: "mq", name: "Middle Quenya" },
    { code: "nq", name: "neo-Quenya" },
  ],
  reading: {
    speaker: null,
    noise: 0.5,
    pace: 1.1,
    length_noise: 0.333,
    silence_before_seconds: 0.25,
    silence_after_sentence_seconds: 0.6,
    peak: 0.89,
    rise: 0,
    rise_from: 0.5,
    rise_full_at: 0.75,
    mp3_kilobits: 96,
    mp3_samples_per_second: 44100,
  },
});

/** A third language, as an owner's `config.json` may define one. */
const TELERIN = Object.freeze({
  name: "Telerin",
  tag: "art-x-telerin",
  kind: "an Elvish language of J. R. R. Tolkien's",
  stages: [{ code: "t", name: "Telerin" }],
});

describe("the languages the settings define", () => {
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "languages-"));
  });

  after(() => fs.rmSync(folder, { recursive: true, force: true }));

  /**
   * Writes a settings file in the test's folder.
   *
   * @param {string} name - Its name
   * @param {object|string} holds - What it holds: settings, written as JSON, or its text as it is
   * @returns {string} Its path
   */
  function written(name, holds) {
    const file = path.join(folder, name);
    fs.writeFileSync(
      file,
      typeof holds === "string" ? holds : JSON.stringify(holds),
    );
    return file;
  }

  it("are Sindarin and Quenya in the shipped defaults, each with its three stages and the figures of its reading, and Sindarin is the language a tool works in when none is named", () => {
    assert.deepEqual(readShippedSettings(), {
      language: "sindarin",
      languages: { sindarin: SINDARIN, quenya: QUENYA },
    });
  });

  it("are refused in shipped defaults that leave a setting out, or that name a language they do not define", () => {
    assert.throws(
      () => readShippedSettings(written("empty.json", {})),
      ({ message }) =>
        message ===
        [
          "config-example.json → language is missing",
          "config-example.json → languages is missing",
        ].join("\n"),
    );
    assert.throws(
      () =>
        readShippedSettings(
          written("other.json", {
            language: "telerin",
            languages: { sindarin: SINDARIN },
          }),
        ),
      /^Error: config-example\.json → language must be one of the languages defined \(sindarin\); it is "telerin"$/,
    );
  });

  it("gain each language an owner's config.json defines, the shipped ones kept or replaced whole, and take its language as the one to work in", () => {
    const shipped = readShippedSettings();
    assert.deepEqual(
      readSettings(
        shipped,
        written("own.json", {
          language: "telerin",
          languages: { telerin: TELERIN },
        }),
      ),
      {
        language: "telerin",
        languages: { sindarin: SINDARIN, quenya: QUENYA, telerin: TELERIN },
      },
    );
    assert.deepEqual(
      readSettings(
        shipped,
        written("more.json", { languages: { telerin: TELERIN } }),
      ).language,
      "sindarin",
    );
    const lateQuenya = { ...QUENYA, stages: [{ code: "q", name: "Quenya" }] };
    assert.deepEqual(
      readSettings(
        shipped,
        written("less.json", { languages: { quenya: lateQuenya } }),
      ).languages,
      { sindarin: SINDARIN, quenya: lateQuenya },
    );
    assert.deepEqual(
      readSettings(shipped, path.join(folder, "none.json")),
      shipped,
    );
  });

  it("are refused in a config.json with a key that is no setting, a key or a value of the wrong form, a language that lacks a part, a reading that lacks a figure or has one of the wrong kind or one that is no figure, or a language to work in that no file defines, every problem listed", () => {
    const shipped = readShippedSettings();
    const { peak, ...unpeaked } = SINDARIN.reading;
    assert.equal(peak, 0.89);
    assert.throws(
      () =>
        readSettings(
          shipped,
          written("bad.json", {
            colour: "blue",
            languages: {
              "Bad Key": { ...QUENYA, tag: "x", stages: [] },
              telerin: { name: "Telerin", tag: "tlr", stages: [{ code: "T" }] },
              sylvan: {
                ...TELERIN,
                reading: { ...unpeaked, pace: "slow", tune: 1 },
              },
            },
          }),
        ),
      ({ message }) =>
        [
          "config.json → colour is not a setting this tool reads",
          'config.json → languages has the key "Bad Key", which must be a language\'s key: small letters, digits and hyphens, a letter first',
          'config.json → languages.Bad Key.tag must be a language tag, as a web page\'s lang attribute takes one, such as sjn; it is "x"',
          "config.json → languages.Bad Key.stages must be a list of at least one stage; it is []",
          "config.json → languages.telerin.kind is missing",
          "config.json → languages.telerin.stages[0].name is missing",
          'config.json → languages.telerin.stages[0].code must be a code of Eldamo\'s for a stage of a language: one to eight small letters, such as ns; it is "T"',
          "config.json → languages.sylvan.reading.peak is missing",
          "config.json → languages.sylvan.reading.tune is not a setting this tool reads",
          'config.json → languages.sylvan.reading.pace must be a number above 0; it is "slow"',
        ].every((problem) => message.split("\n").includes(problem)),
    );
    assert.throws(
      () => readSettings(shipped, written("far.json", { language: "telerin" })),
      /^Error: config\.json → language must be one of the languages defined \(sindarin, quenya\); it is "telerin"$/,
    );
    assert.throws(
      () => readSettings(shipped, written("broken.json", "{ not json")),
      /broken\.json is not valid JSON/,
    );
  });

  it("stand as shipped for a command line whose config.json is refused, with the refusal for it to stop on, and are refused outright with the shipped defaults", () => {
    const own = written("refused.json", { colour: "blue" });
    const { settings, refusal } = commandLineSettings({ own });
    assert.deepEqual(settings, readShippedSettings());
    assert.equal(
      refusal,
      "config.json → colour is not a setting this tool reads",
    );
    assert.deepEqual(
      commandLineSettings({ own: path.join(folder, "none.json") }),
      { settings: readShippedSettings(), refusal: null },
    );
    assert.throws(
      () => commandLineSettings({ shipped: written("no.json", {}), own }),
      /config-example\.json → language is missing/,
    );
  });

  it("are each given with its key, named when the settings define none of that key, and listed for a help with their stages", () => {
    const settings = {
      language: "sindarin",
      languages: { sindarin: SINDARIN, quenya: QUENYA },
    };
    assert.deepEqual(languageOf(settings, "quenya"), {
      key: "quenya",
      ...QUENYA,
    });
    assert.throws(
      () => languageOf(settings, "telerin"),
      /^Error: The settings define no language "telerin": they define sindarin, quenya$/,
    );
    assert.equal(
      languagesHelp(settings),
      "  sindarin  Sindarin: s Sindarin, n Noldorin, ns neo-Sindarin\n  quenya  Quenya: q Quenya, mq Middle Quenya, nq neo-Quenya",
    );
  });
});
