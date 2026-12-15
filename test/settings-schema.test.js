/**
 * Tests of `lib/settings-schema.js`: the one Ajv setup, the kinds of value
 * the settings files share, and the problems a file has, in the words its
 * schema carries.
 * @module test/settings-schema.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  KINDS,
  compileSettingsSchema,
  settingsProblems,
} from "../lib/settings-schema.js";

/** The schema of a small settings file, as a tool's would be. */
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["language"],
  properties: {
    language: KINDS.text,
    speaker: KINDS.textOrNone,
    pace: KINDS.above0,
    mp3_kilobits: KINDS.wholeAbove0,
    project_address: KINDS.url,
  },
};

/**
 * The problems of settings held to a schema.
 *
 * @param {Object} schema - The schema
 * @param {*} settings - The settings
 * @returns {string[]} The problems
 */
function problemsOf(schema, settings) {
  return settingsProblems(
    "config.json",
    compileSettingsSchema(schema),
    settings,
  );
}

describe("compileSettingsSchema", () => {
  it("passes settings that hold to the schema, and keeps one check for one schema", () => {
    const check = compileSettingsSchema(SCHEMA);
    assert.equal(check({ language: "sindarin", speaker: null }), true);
    assert.equal(compileSettingsSchema(SCHEMA), check);
  });

  it("refuses a schema with a keyword Ajv does not know, as strict asks", () => {
    assert.throws(() =>
      compileSettingsSchema({ type: "object", colour: "green" }),
    );
  });
});

describe("the kinds of value", () => {
  it("each take what their words say, and refuse the rest", () => {
    const takes = (valueKind, value) => compileSettingsSchema(valueKind)(value);
    assert.equal(takes(KINDS.text, "Ithil"), true);
    assert.equal(takes(KINDS.text, ""), false);
    assert.equal(takes(KINDS.textOrNone, null), true);
    assert.equal(takes(KINDS.textOrNone, ""), false);
    assert.equal(takes(KINDS.above0, 0.5), true);
    assert.equal(takes(KINDS.above0, 0), false);
    assert.equal(takes(KINDS.wholeAbove0, 64), true);
    assert.equal(takes(KINDS.wholeAbove0, 1.5), false);
    assert.equal(takes(KINDS.url, "https://example.org/voice"), true);
    assert.equal(takes(KINDS.url, "ftp://example.org/voice"), false);
  });
});

describe("settingsProblems", () => {
  it("finds no problem in settings that hold to the schema", () => {
    assert.deepEqual(problemsOf(SCHEMA, { language: "quenya", pace: 1 }), []);
  });

  it("names every value at fault at once, in the words of its kind, a key the schema does not name, and a key that is missing", () => {
    assert.deepEqual(
      problemsOf(SCHEMA, { pace: 0, mp3_kilobits: 2.5, colour: "green" }),
      [
        "config.json → language is missing",
        "config.json → colour is not a setting this tool reads",
        "config.json → pace must be a number above 0; it is 0",
        "config.json → mp3_kilobits must be a whole number above 0; it is 2.5",
      ],
    );
  });

  it("names a value inside an object or a list by its path", () => {
    const schema = {
      type: "object",
      properties: {
        languages: {
          type: "object",
          properties: {
            sindarin: { type: "object", properties: { name: KINDS.text } },
          },
        },
        sentences: { type: "array", items: KINDS.text },
      },
    };
    assert.deepEqual(
      problemsOf(schema, {
        languages: { sindarin: { name: "" } },
        sentences: ["Ithil", 3],
      }),
      [
        'config.json → languages.sindarin.name must be text that is not empty; it is ""',
        "config.json → sentences[1] must be text that is not empty; it is 3",
      ],
    );
  });

  it("refuses a value no shape of a choice fits in one line, in the words of the schema that offers the choice", () => {
    const schema = {
      type: "object",
      properties: {
        stage: {
          description: "a code of one stage of the language",
          anyOf: [{ const: "S" }, { const: "Q" }],
        },
      },
    };
    assert.deepEqual(problemsOf(schema, { stage: "N" }), [
      'config.json → stage must be a code of one stage of the language; it is "N"',
    ]);
  });

  it("names a key its object's propertyNames refuses as the key, in the words of the key's schema", () => {
    const schema = {
      type: "object",
      properties: {
        languages: {
          type: "object",
          propertyNames: {
            description: "a key of lowercase letters",
            pattern: "^[a-z]+$",
          },
        },
      },
    };
    assert.deepEqual(problemsOf(schema, { languages: { Sindarin: {} } }), [
      'config.json → languages has the key "Sindarin", which must be a key of lowercase letters',
    ]);
  });

  it("names a key another key needs as missing, and the key that needs it", () => {
    const schema = {
      type: "object",
      properties: { voice: KINDS.text, voice_address: KINDS.url },
      dependentRequired: { voice: ["voice_address"] },
    };
    assert.deepEqual(problemsOf(schema, { voice: "Piper" }), [
      "config.json → voice_address is missing, since voice is set",
    ]);
  });

  it("names the place and the rule of a value whose schema is writeOnly, but never the value, which may be a secret", () => {
    const schema = {
      type: "object",
      properties: { key: { ...KINDS.wholeAbove0, writeOnly: true } },
    };
    assert.deepEqual(problemsOf(schema, { key: "hidden-value" }), [
      "config.json → key must be a whole number above 0",
    ]);
  });
});
