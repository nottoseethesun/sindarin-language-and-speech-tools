/**
 * JSON Schema for settings files: the one Ajv setup, the format code
 * checks, the kinds of value with the words a refusal uses, and the
 * problems a file has, in those words.
 * @module lib/settings-schema
 *
 * What: a tool keeps settings in a JSON file, such as `config.json`, a
 * reading's figures or a listening page's words. Before a tool reads a
 * setting, it checks the file against a JSON Schema, a description of the
 * keys the file may hold and the kind of value each takes: an object of
 * settings names each key it takes and refuses any other
 * (`additionalProperties: false`), so a misspelled or misplaced setting
 * stops the run instead of being ignored, and a value of the wrong kind is
 * refused before the tool uses it. An object keyed by names the user
 * chooses holds each key to a form (`propertyNames`) rather than to a
 * list. Every problem is listed at once.
 *
 * How: Ajv, the JSON Schema validator, compiles a schema the first time it
 * is asked for, and keeps the check for that same schema object
 * (`compileSettingsSchema`), by draft 2020-12, strict, so a keyword or
 * format it does not know is a mistake refused as the schema compiles
 * rather than a rule skipped, with every error, so a check lists every
 * problem, and verbose, so each error carries the schema and the value it
 * is about. What JSON Schema cannot say, code says, as a named format:
 * `http-url`, an http or https url (`lib/http-url.js`). `KINDS` holds the
 * kinds of value the settings files share, each a schema whose
 * `description` is the words for what passes it, such as "a whole number
 * above 0". `settingsProblems` words Ajv's errors, one line for each value
 * at fault: "config.json → language must be text that is not empty; it
 * is 3", "config.json → colour is not a setting this tool reads",
 * "config.json → languages is missing". A value whose schema is marked
 * `writeOnly` is not quoted, since it may hold a secret. A value that fits
 * no shape a schema offers it (`oneOf`, `anyOf`) is refused in one line,
 * in the words of the schema that offers the shapes, a key another key
 * needs (`dependentRequired`) is named missing with the key that needs
 * it, and a key that fails its object's `propertyNames` is named as the
 * key, in its schema's words.
 *
 * Fit: `lib/settings-file.js` reads a settings file and checks it with
 * these. They are a copy of crypto-price-fetchers' `lib/settings-schema.js`,
 * cut to the format and the kinds of value this repo's settings use, and
 * kept here so the package installs none of that library's own
 * dependencies ([Its Dependencies](../docs/publishing-to-npm.md#its-dependencies)).
 */

import Ajv2020 from "ajv/dist/2020.js";
import { isHttpUrl } from "./http-url.js";

/** The formats every settings schema may name, each checked by code. */
export const FORMATS = Object.freeze({ "http-url": isHttpUrl });

/**
 * Each schema compiled, by the schema, so a file read again is checked
 * without compiling its schema anew.
 */
const COMPILED = new WeakMap();

/**
 * Compiles a settings file's schema with Ajv, by draft 2020-12, strict,
 * with every error and verbose ones, and the formats `FORMATS` names; or
 * gives the check compiled before for the same schema object.
 *
 * @param {Object} schema - The JSON Schema
 * @returns {import('ajv').ValidateFunction} The compiled check, whose `errors` hold the problems of the last value it refused
 * @throws {Error} When the schema uses a keyword or a format Ajv does not know
 */
export function compileSettingsSchema(schema) {
  if (!COMPILED.has(schema)) {
    const ajv = new Ajv2020({ strict: true, allErrors: true, verbose: true });
    for (const [name, check] of Object.entries(FORMATS)) {
      ajv.addFormat(name, { type: "string", validate: check });
    }
    COMPILED.set(schema, ajv.compile(schema));
  }
  return COMPILED.get(schema);
}

/**
 * A kind of value: its schema, whose `description` is the words for what
 * passes it.
 *
 * @param {string} what - The words, such as "a number above 0"
 * @param {Object} schema - The JSON Schema
 * @returns {Readonly<Object>} The schema, described
 */
function kind(what, schema) {
  return Object.freeze({ ...schema, description: what });
}

/** The kinds of value the settings files share. */
export const KINDS = Object.freeze({
  text: kind("text that is not empty", { type: "string", minLength: 1 }),
  textOrNone: kind("text that is not empty, or null for none", {
    type: ["string", "null"],
    minLength: 1,
  }),
  wholeAbove0: kind("a whole number above 0", { type: "integer", minimum: 1 }),
  above0: kind("a number above 0", { type: "number", exclusiveMinimum: 0 }),
  url: kind("an http or https url", { type: "string", format: "http-url" }),
});

/**
 * A JSON pointer as the path a problem names: `/languages/sindarin/name`
 * as `languages.sindarin.name`, and `/sentences/0` as `sentences[0]`.
 *
 * @param {string} pointer - The pointer
 * @returns {string} The path
 */
function dotted(pointer) {
  return pointer
    .split("/")
    .slice(1)
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"))
    .reduce((at, part) => {
      if (/^[0-9]+$/.test(part)) return `${at}[${part}]`;
      return at === "" ? part : `${at}.${part}`;
    }, "");
}

/**
 * The path of a key under another.
 *
 * @param {string} at - The path of the object the key is in, "" for the file's top
 * @param {string} key - The key
 * @returns {string} The key's path
 */
function under(at, key) {
  return at === "" ? key : `${at}.${key}`;
}

/**
 * The keywords of a schema that offers a value a choice of shapes. When no
 * shape fits, Ajv reports each shape's own errors as well; the value is
 * refused in one line, in the words of the schema that offers the choice.
 */
const CHOICES = new Set(["anyOf", "oneOf"]);

/**
 * One of Ajv's errors, as the place it is about and the words for it.
 *
 * @param {string} file - The file's name, which the words begin with
 * @param {import('ajv').ErrorObject} error - The error, verbose
 * @returns {Array<string>} The place, and the words
 */
function refusal(file, error) {
  const at = dotted(error.instancePath);
  if (error.propertyName !== undefined) {
    const holder = at === "" ? file : `${file} → ${at}`;
    const what = error.parentSchema?.description ?? error.message;
    return [
      under(at, error.propertyName),
      `${holder} has the key ${JSON.stringify(error.propertyName)}, which must be ${what}`,
    ];
  }
  if (error.keyword === "additionalProperties") {
    const key = under(at, error.params.additionalProperty);
    return [key, `${file} → ${key} is not a setting this tool reads`];
  }
  if (error.keyword === "required") {
    const key = under(at, error.params.missingProperty);
    return [key, `${file} → ${key} is missing`];
  }
  if (error.keyword === "dependentRequired") {
    const key = under(at, error.params.missingProperty);
    const since = under(at, error.params.property);
    return [key, `${file} → ${key} is missing, since ${since} is set`];
  }
  const place = at === "" ? file : `${file} → ${at}`;
  const what = error.parentSchema?.description ?? error.message;
  if (error.parentSchema?.writeOnly === true)
    return [at, `${place} must be ${what}`];
  return [at, `${place} must be ${what}; it is ${JSON.stringify(error.data)}`];
}

/**
 * Every problem a settings file has, one line for each value at fault,
 * in the words its schema carries.
 *
 * @param {string} file - The file's name, which each line begins with
 * @param {import('ajv').ValidateFunction} validate - The file's compiled schema (`compileSettingsSchema`)
 * @param {*} settings - The file's settings
 * @returns {Array<string>} The problems; none when the settings pass
 */
export function settingsProblems(file, validate, settings) {
  if (validate(settings)) return [];
  const choices = validate.errors
    .filter((error) => CHOICES.has(error.keyword))
    .map((error) => `${error.schemaPath}/`);
  const byPlace = new Map();
  for (const error of validate.errors) {
    if (error.keyword === "propertyNames") continue;
    if (choices.some((choice) => error.schemaPath.startsWith(choice))) continue;
    const [place, words] = refusal(file, error);
    if (!byPlace.has(place)) byPlace.set(place, words);
  }
  return [...byPlace.values()];
}
