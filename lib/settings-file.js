/**
 * Reads a file of settings written in JSON, such as a tool's `config.json`,
 * and checks it against its JSON Schema before the tool takes a setting.
 * @module lib/settings-file
 *
 * What: a tool keeps its settings in a JSON file, which may be the user's
 * own and absent, or one the tool cannot run without. `readSettingsFile`
 * reads it by one rule: a missing file gives no settings, so the tool
 * runs on its defaults, unless the caller marks the file required; a file
 * that cannot be read, is not JSON, or holds no JSON object is an error
 * that names the file, so a broken file never passes for a missing one.
 * Given the file's schema, it checks the file against it
 * (`lib/settings-schema.js`) and refuses a file with any problem, listing
 * every problem at once, one line each.
 *
 * A tool takes its settings from two files: its shipped defaults, the
 * `config-example.json` that ships with it, which must hold every setting
 * the tool reads, so no default is written in its code, and the user's
 * `config.json`, which may be missing, and may give only some settings.
 * `readShippedSettings` and `readOwnSettings` read each, and `laySettings`
 * lays the user's over the shipped: a setting the user gives replaces the
 * shipped one whole, save in a group of settings the tool names, where
 * each field the user gives replaces the same field and the group's other
 * fields stay. The shipped file is held to the settings' schema with every
 * setting required, and every field of each group
 * (`shippedSettingsSchema`); the user's file to the schema as it is, so
 * either refuses a key the schema does not name.
 *
 * Fit: the languages (`lib/languages.js`), a reading's figures
 * (`lib/spoken-reading.js`) and a listening page's words and gloss
 * (`lib/listening-page.js`) are read with it. It is a copy of
 * crypto-price-fetchers' `lib/settings-file.js`, cut to what this repo's
 * tools use, and kept here so the package installs none of that library's
 * own dependencies
 * ([Its Dependencies](../docs/publishing-to-npm.md#its-dependencies)).
 */

import fs from "node:fs";
import { compileSettingsSchema, settingsProblems } from "./settings-schema.js";

/**
 * The error that lists a settings file's problems, one line each.
 *
 * @param {string[]} problems - The problems
 * @returns {Error} The error, its `problems` the list
 */
function problemsError(problems) {
  return Object.assign(new Error(problems.join("\n")), { problems });
}

/**
 * Reads a settings file, and checks it against its schema when given one.
 *
 * @param {string} file - The file's path
 * @param {Object} [options] - How to read it
 * @param {boolean} [options.required=false] - Whether a missing file is an error, rather than no settings
 * @param {Object} [options.schema] - The file's JSON Schema, built from `KINDS` (`lib/settings-schema.js`)
 * @param {string} [options.name=file] - The file's name in a problem, such as 'config.json'
 * @returns {Object<string, *>} The settings: the file's JSON object, or an empty object for a missing file that is not required
 * @throws {Error} When the file cannot be read, or is missing and required, is not JSON, holds no JSON object, or has a problem its schema finds; then `problems` lists each problem
 */
export function readSettingsFile(
  file,
  { required = false, schema, name = file } = {},
) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT" && !required) return {};
    throw new Error(`Cannot read ${file}: ${error.message}`, { cause: error });
  }
  let settings;
  try {
    settings = JSON.parse(text);
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${error.message}`, {
      cause: error,
    });
  }
  if (
    settings === null ||
    typeof settings !== "object" ||
    Array.isArray(settings)
  ) {
    throw new Error(`${file} holds no JSON object`);
  }
  if (schema === undefined) return settings;
  const problems = settingsProblems(
    name,
    compileSettingsSchema(schema),
    settings,
  );
  if (problems.length > 0) throw problemsError(problems);
  return settings;
}

/**
 * A tool's two settings files, and how to check them.
 *
 * @typedef {Object} SettingsFiles
 * @property {string} [shippedFile] - The shipped defaults: the tool's `config-example.json`
 * @property {string} [ownFile] - The user's settings: the tool's `config.json`
 * @property {Object} [schema] - The JSON Schema of the settings, built from `KINDS` (`lib/settings-schema.js`): an object that names each setting the tool reads, none of them required, and refuses any other key; with none, neither file is checked
 * @property {string[]} [groups=[]] - The settings that are groups of fields, which the user's file may give in part (`laySettings`)
 * @property {string} [shippedName=shippedFile] - The shipped file's name in a problem, such as 'config-example.json'
 * @property {string} [ownName=ownFile] - The user's file's name in a problem, such as 'config.json'
 */

/**
 * The JSON Schema a tool's shipped defaults are held to: the schema of its
 * settings, with every setting it names required, and, in each group of
 * settings, every field the group names. A comment, a key whose name
 * starts with `_`, is no setting, and is not required.
 *
 * @param {Object} schema - The JSON Schema of the settings, which names each setting, none of them required
 * @param {string[]} [groups=[]] - The settings that are groups of fields
 * @returns {Object} The shipped defaults' schema
 */
export function shippedSettingsSchema(schema, groups = []) {
  return {
    ...schema,
    required: Object.keys(schema.properties).filter(
      (name) => !name.startsWith("_"),
    ),
    properties: Object.fromEntries(
      Object.entries(schema.properties).map(([name, kind]) => [
        name,
        groups.includes(name) && kind.properties !== undefined
          ? { ...kind, required: Object.keys(kind.properties) }
          : kind,
      ]),
    ),
  };
}

/**
 * Lays the user's settings over a tool's shipped defaults: a setting the
 * user gives replaces the shipped one whole, save a group of settings, in
 * which each field the user gives replaces the same field, and the group's
 * other fields stay.
 *
 * @param {Object<string, *>} shipped - The shipped defaults
 * @param {Object<string, *>} own - The user's settings, which may give only some
 * @param {string[]} [groups=[]] - The settings that are groups of fields
 * @returns {Object<string, *>} The settings
 */
export function laySettings(shipped, own, groups = []) {
  const laid = { ...shipped, ...own };
  for (const group of groups) {
    if (Object.hasOwn(own, group))
      laid[group] = { ...shipped[group], ...own[group] };
  }
  return laid;
}

/**
 * Reads a tool's shipped defaults, which must hold every setting its
 * schema names (`shippedSettingsSchema`).
 *
 * @param {SettingsFiles} files - The tool's settings files
 * @returns {Object<string, *>} The shipped defaults
 * @throws {Error} When the file is missing, cannot be read, is not JSON, holds no JSON object, or has a problem its schema finds, a setting left out among them, every problem listed
 */
export function readShippedSettings(files) {
  return readSettingsFile(files.shippedFile, {
    required: true,
    schema:
      files.schema === undefined
        ? undefined
        : shippedSettingsSchema(files.schema, files.groups),
    name: files.shippedName,
  });
}

/**
 * Reads the user's settings file, which may give only some settings, and
 * gives no settings when it is missing.
 *
 * @param {SettingsFiles} files - The tool's settings files
 * @returns {Object<string, *>} The user's settings
 * @throws {Error} When the file cannot be read, is not JSON, holds no JSON object, or has a problem its schema finds, every problem listed
 */
export function readOwnSettings(files) {
  return readSettingsFile(files.ownFile, {
    schema: files.schema,
    name: files.ownName,
  });
}
