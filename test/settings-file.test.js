/**
 * Tests of `lib/settings-file.js`, which reads a settings file written in
 * JSON and checks it against its schema, and reads a tool's shipped
 * defaults and the user's settings laid over them.
 * @module test/settings-file.test
 *
 * Each file a test reads is one it writes into a temp folder of its own,
 * removed when the file of tests ends.
 */

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  laySettings,
  readOwnSettings,
  readSettingsFile,
  readShippedSettings,
  shippedSettingsSchema,
} from "../lib/settings-file.js";
import { KINDS } from "../lib/settings-schema.js";

/** The temp folder the tests write their files into. */
const FOLDER = fs.mkdtempSync(path.join(os.tmpdir(), "settings-file-"));

after(() => fs.rmSync(FOLDER, { recursive: true, force: true }));

/**
 * Writes a file into the tests' temp folder.
 *
 * @param {string} name - The file's name
 * @param {string|Object} content - Its text, or an object written as JSON
 * @returns {string} The file's path
 */
function written(name, content) {
  const file = path.join(FOLDER, name);
  fs.writeFileSync(
    file,
    typeof content === "string" ? content : JSON.stringify(content),
  );
  return file;
}

/** A tool's settings: a language, and a group of languages by key. */
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    _language_comment: KINDS.text,
    language: KINDS.text,
    languages: {
      type: "object",
      additionalProperties: false,
      properties: { sindarin: KINDS.text, quenya: KINDS.text },
    },
  },
};

describe("readSettingsFile", () => {
  it("gives the file's JSON object, every field kept", () => {
    const file = written("plain.json", { language: "sindarin", rise: [1, 2] });
    assert.deepEqual(readSettingsFile(file), {
      language: "sindarin",
      rise: [1, 2],
    });
  });

  it("gives no settings for a missing file, unless the caller marks it required", () => {
    const missing = path.join(FOLDER, "missing.json");
    assert.deepEqual(readSettingsFile(missing), {});
    assert.throws(
      () => readSettingsFile(missing, { required: true }),
      (error) => error.message.startsWith(`Cannot read ${missing}: `),
    );
  });

  it("refuses a file that is not JSON, or JSON that is not an object, naming the file", () => {
    const broken = written("broken.json", "{ language: sindarin");
    assert.throws(
      () => readSettingsFile(broken),
      (error) => error.message.startsWith(`${broken} is not valid JSON: `),
    );
    for (const json of ["[1]", "null", '"sindarin"']) {
      const file = written("not-object.json", json);
      assert.throws(() => readSettingsFile(file), {
        message: `${file} holds no JSON object`,
      });
    }
  });

  it("with the file's schema, gives the settings when it finds no problem, and refuses the file with every problem listed under the name given", () => {
    const good = written("good.json", { language: "quenya" });
    assert.deepEqual(readSettingsFile(good, { schema: SCHEMA }), {
      language: "quenya",
    });
    const bad = written("bad.json", { language: "", colour: "green" });
    assert.throws(
      () => readSettingsFile(bad, { schema: SCHEMA, name: "config.json" }),
      (error) => {
        assert.deepEqual(error.problems, [
          "config.json → colour is not a setting this tool reads",
          'config.json → language must be text that is not empty; it is ""',
        ]);
        assert.equal(error.message, error.problems.join("\n"));
        return true;
      },
    );
  });
});

describe("a tool's shipped defaults and the user's settings", () => {
  it("hold the shipped defaults to every setting and every field of a group, but a comment, and list each one left out", () => {
    const schema = shippedSettingsSchema(SCHEMA, ["languages"]);
    assert.deepEqual(schema.required, ["language", "languages"]);
    assert.deepEqual(schema.properties.languages.required, [
      "sindarin",
      "quenya",
    ]);
    const shipped = written("config-example.json", {
      languages: { sindarin: "Sindarin" },
    });
    assert.throws(
      () =>
        readShippedSettings({
          shippedFile: shipped,
          schema: SCHEMA,
          groups: ["languages"],
          shippedName: "config-example.json",
        }),
      (error) => {
        assert.deepEqual(error.problems, [
          "config-example.json → language is missing",
          "config-example.json → languages.quenya is missing",
        ]);
        return true;
      },
    );
  });

  it("give no user's settings when the user keeps no config.json, and refuse one with a problem", () => {
    assert.deepEqual(
      readOwnSettings({
        ownFile: path.join(FOLDER, "no-config.json"),
        schema: SCHEMA,
      }),
      {},
    );
    const own = written("config.json", { language: 7 });
    assert.throws(
      () =>
        readOwnSettings({
          ownFile: own,
          schema: SCHEMA,
          ownName: "config.json",
        }),
      {
        message:
          "config.json → language must be text that is not empty; it is 7",
      },
    );
  });

  it("lay the user's settings over the shipped: a setting given replaces the shipped one whole, and in a group each field given replaces the same field", () => {
    const shipped = {
      language: "sindarin",
      languages: { sindarin: "Sindarin", quenya: "Quenya" },
    };
    assert.deepEqual(
      laySettings(
        shipped,
        { language: "quenya", languages: { quenya: "Eldarin" } },
        ["languages"],
      ),
      {
        language: "quenya",
        languages: { sindarin: "Sindarin", quenya: "Eldarin" },
      },
    );
    assert.deepEqual(laySettings(shipped, {}, ["languages"]), shipped);
  });
});
