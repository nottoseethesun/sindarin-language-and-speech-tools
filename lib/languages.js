/**
 * The languages the tools work in, as the repo's settings define them,
 * and the one a tool works in when none is named.
 * @module lib/languages
 *
 * What: the repo's tools are for the languages J. R. R. Tolkien invented.
 * What a tool needs to know of a language that is not a rule in code is a
 * setting: the language's name, its tag for a web page, what kind of
 * language it is, the stages of it that Eldamo, the lexicon the
 * lookup reads, files its words under, and, for a language the reading
 * tool speaks, the figures of a reading that is handed no file of them.
 * The settings define each language
 * under a key, such as `sindarin`, which is what `--language` takes on a
 * command line, and name the key of the language a tool works in when
 * that option is left out.
 *
 * How: the settings are read from two files, as every tool of the
 * owner's projects reads its settings, with the repo's reader of settings
 * files (`lib/settings-file.js`). The shipped defaults, `config-example.json`,
 * which git keeps at the repo's top folder and the package ships, must
 * hold every setting, so no default is written in a tool's code. The
 * user's `config.json`, in the folder of the user's settings
 * (`settingsFolder`, `lib/home-folders.js`), which an update of the
 * tools leaves as it is, and which may be missing, is laid over them: its `language` replaces the shipped one, and each language it
 * defines is added to the shipped ones, or replaces the one of its key
 * whole. Each file is held to `SETTINGS_SCHEMA`, and a language the
 * settings name as the one to work in must be one they define.
 *
 * Fit: the command lines of the three tools and of the builder of a
 * listening page read the settings with `commandLineSettings`, give
 * `--language` its choices and its default from them, and hand their
 * modules the language chosen. The sounds tool and the reading tool need
 * a language's rules of sounds too, which are code
 * (`lib/language-sounds.js`). The module reads no file as it loads.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  laySettings,
  readOwnSettings,
  readShippedSettings as readShippedFile,
} from "./settings-file.js";
import { KINDS } from "./settings-schema.js";
import { settingsFolder } from "./home-folders.js";
import { FIGURES_SCHEMA } from "./spoken-reading.js";

/** The shipped defaults' name in a problem. */
const SHIPPED_NAME = "config-example.json";

/** The user's settings' name in a problem. */
const OWN_NAME = "config.json";

/** The settings that are groups: the user's languages are added to the shipped ones. */
const GROUPS = Object.freeze(["languages"]);

/** A language's key, as a kind of value: what `--language` takes. */
const LANGUAGE_KEY = Object.freeze({
  type: "string",
  pattern: "^[a-z][a-z0-9-]*$",
  description:
    "a language's key: small letters, digits and hyphens, a letter first",
});

/** A language's tag, as a kind of value: what a web page's `lang` takes. */
const LANGUAGE_TAG = Object.freeze({
  type: "string",
  pattern: "^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$",
  description:
    "a language tag, as a web page's lang attribute takes one, such as sjn",
});

/** Eldamo's code for a stage of a language, as a kind of value. */
const STAGE_CODE = Object.freeze({
  type: "string",
  pattern: "^[a-z]{1,8}$",
  description:
    "a code of Eldamo's for a stage of a language: one to eight small letters, such as ns",
});

/** A stage of a language: Eldamo's code for it, and its name. */
const STAGE = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["code", "name"],
  properties: { code: STAGE_CODE, name: KINDS.text },
});

/**
 * A language: its name, its tag, what kind of language it is, in words
 * that follow its name, and its stages, the one listed first and whose
 * grammar articles are printed at their head; and, for a language the
 * reading tool speaks, the figures of a reading that is handed no file of
 * them (`FIGURES_SCHEMA`), which a language with no voice leaves out.
 */
const LANGUAGE = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["name", "tag", "kind", "stages"],
  properties: {
    name: KINDS.text,
    tag: LANGUAGE_TAG,
    kind: KINDS.text,
    stages: {
      type: "array",
      minItems: 1,
      items: STAGE,
      description: "a list of at least one stage",
    },
    reading: {
      ...FIGURES_SCHEMA,
      description:
        "the figures of a reading: its speaker, pace, pauses and rise",
    },
  },
});

/**
 * The JSON Schema of the settings: the key of the language a tool works
 * in when none is named, the languages by their keys, and no other key.
 */
export const SETTINGS_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  properties: {
    language: LANGUAGE_KEY,
    languages: {
      type: "object",
      minProperties: 1,
      propertyNames: LANGUAGE_KEY,
      additionalProperties: LANGUAGE,
      description: "at least one language, under its key",
    },
  },
});

/**
 * The shipped defaults.
 *
 * @returns {string} The path of `config-example.json`, at the top folder of the repo, or of the package npm installed
 */
function shippedFile() {
  return fileURLToPath(new URL(`../${SHIPPED_NAME}`, import.meta.url));
}

/**
 * The user's settings.
 *
 * @returns {string} The path of `config.json`, in the folder of the user's settings
 */
function ownFile() {
  return path.join(settingsFolder(), OWN_NAME);
}

/**
 * Settings whose `language` is one of the languages they define.
 *
 * @param {{language: string, languages: Object<string, object>}} settings - The settings
 * @param {string} name - The file's name in a problem
 * @returns {{language: string, languages: Object<string, object>}} The settings
 * @throws {Error} When they define no language of that key, naming those they define
 */
function withLanguageDefined(settings, name) {
  if (Object.hasOwn(settings.languages, settings.language)) return settings;
  throw new Error(
    `${name} → language must be one of the languages defined (${Object.keys(settings.languages).join(", ")}); it is ${JSON.stringify(settings.language)}`,
  );
}

/**
 * Reads the shipped defaults, checked against the schema, with every
 * setting required.
 *
 * @param {string} [file] - The shipped defaults: `config-example.json` at the top folder of the repo, or of the package npm installed, unless a test names another
 * @returns {{language: string, languages: Object<string, object>}} The settings
 * @throws {Error} When the file is missing, cannot be read, is not JSON, has a problem the schema finds, a setting left out among them, every problem listed, or names a language it does not define
 */
export function readShippedSettings(file = shippedFile()) {
  return withLanguageDefined(
    readShippedFile({
      shippedFile: file,
      schema: SETTINGS_SCHEMA,
      groups: GROUPS,
      shippedName: SHIPPED_NAME,
    }),
    SHIPPED_NAME,
  );
}

/**
 * Lays the settings of `config.json` over the shipped defaults, once
 * `config.json` holds to the schema; a missing one gives none.
 *
 * @param {{language: string, languages: Object<string, object>}} shipped - The shipped defaults (`readShippedSettings`)
 * @param {string} [file] - `config.json` in the folder of the user's settings, unless a test names another
 * @returns {{language: string, languages: Object<string, object>}} The settings: the user's `language` in place of the shipped one, and the user's languages added to the shipped ones, each replacing the one of its key whole
 * @throws {Error} When the file cannot be read, is not JSON, has a problem the schema finds, every problem listed, or names a language that neither file defines
 */
export function readSettings(shipped, file = ownFile()) {
  const own = readOwnSettings({
    ownFile: file,
    schema: SETTINGS_SCHEMA,
    ownName: OWN_NAME,
  });
  return withLanguageDefined(laySettings(shipped, own, GROUPS), OWN_NAME);
}

/**
 * The settings a command line is built with, and why the user's were
 * refused, if they were. With `config.json` refused, the shipped defaults
 * stand in, so that the command line still answers `--help`, and the
 * command line stops every other run with the refusal.
 *
 * @param {{shipped?: string, own?: string}} [files] - The two files, unless a test names others
 * @returns {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} The settings, and the refusal of `config.json`, or null
 * @throws {Error} When the shipped defaults are refused
 */
export function commandLineSettings(files = {}) {
  const shipped = readShippedSettings(files.shipped);
  try {
    return { settings: readSettings(shipped, files.own), refusal: null };
  } catch (error) {
    return { settings: shipped, refusal: error.message };
  }
}

/**
 * A language the settings define, with its key.
 *
 * @param {{languages: Object<string, object>}} settings - The settings
 * @param {string} key - The language's key
 * @returns {{key: string, name: string, tag: string, kind: string, stages: {code: string, name: string}[]}} The language
 * @throws {Error} When the settings define no language of that key
 */
export function languageOf(settings, key) {
  if (!Object.hasOwn(settings.languages, key)) {
    throw new Error(
      `The settings define no language ${JSON.stringify(key)}: they define ${Object.keys(settings.languages).join(", ")}`,
    );
  }
  return { key, ...settings.languages[key] };
}

/**
 * The languages as a command line's help lists them, one to a line: each
 * key, the language's name, and its stages with Eldamo's codes.
 *
 * @param {{languages: Object<string, {name: string, stages: {code: string, name: string}[]}>}} settings - The settings
 * @returns {string} The lines, each two spaces in
 */
export function languagesHelp(settings) {
  return Object.entries(settings.languages)
    .map(([key, { name, stages }]) => {
      const listed = stages.map((stage) => `${stage.code} ${stage.name}`);
      return `  ${key}  ${name}: ${listed.join(", ")}`;
    })
    .join("\n");
}
