/**
 * Builds a listening page: a web page that plays the spoken reading of a
 * caption in one of Tolkien's languages, and shows the caption's words.
 * @module lib/listening-page
 *
 * What: GitHub's page for an audio file kept in a repo has no player, so
 * a project whose README gives a caption in Sindarin, or in another of
 * the languages the repo's settings define (`lib/languages.js`), links to
 * a page of its own site, on GitHub Pages, that plays the caption's
 * reading. This
 * module builds that page for any caption: it writes the caption's words
 * into the page this repo keeps, `assets/listening-page/index.html`, and
 * puts the page, as `index.html`, and a copy of the reading in a folder.
 * The folder is for a project to copy into its own repo and publish with
 * its own build of GitHub Pages; this module publishes nothing.
 *
 * How:
 *
 * - The page's own words, those that differ from one caption to the next
 *   and are not the caption's, come from a JSON file, the page file,
 *   checked against `PAGE_SCHEMA` with crypto-price-fetchers' shared
 *   reader of settings files, so none is written in this code.
 * - The caption comes from the gloss the reading was made from: its
 *   sentences in the language, each under the language's key, such as
 *   `sindarin`, and the English each renders, each joined by one space.
 * - The language's name, its tag and what kind of language it is, which
 *   the page says and marks its text with, come from the repo's settings.
 * - The page keeps a name between `{{` and `}}` where each value goes,
 *   and `pageFrom` writes the values in, with the characters HTML reads
 *   as markup written as text. A page that asks for a value it is not
 *   given, and a value the page has no place for, each stop the build,
 *   so a change to the page that would drop words from it is found when
 *   a page is built, which the tests do.
 * - Everything is read and checked before anything is written, and a
 *   folder that holds a file that is not the build's is refused, so a
 *   build never mixes with other files.
 *
 * Fit: `bin/end-user/listening-page.js` is its command line.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSettingsFile } from "crypto-price-fetchers/lib/settings-file";
import { KINDS } from "crypto-price-fetchers/lib/settings-schema";

/** The page's name in the folder: the file a web server gives for a folder. */
const PAGE_NAME = "index.html";

/** A name in the page that a value is written in place of. */
const PAGE_NAME_MARK = /\{\{(\w+)\}\}/g;

/** Each character HTML reads as markup, with how it is written as text. */
const AS_TEXT = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

/** The name of an MP3 file with no folder, as a kind of value in a page file. */
const MP3_NAME = Object.freeze({
  type: "string",
  pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*\\.mp3$",
  description:
    "the name of an MP3 file, with no folder: letters, digits, dots, hyphens and underscores, ending in .mp3",
});

/** The words of a page file, each with the kind of value it takes. */
const PAGE_WORDS = Object.freeze({
  project: KINDS.text,
  project_address: KINDS.url,
  heading: KINDS.text,
  introduction: KINDS.text,
  voice_note: KINDS.text,
  voice: KINDS.text,
  voice_address: KINDS.url,
  voice_credit: KINDS.text,
  lead: KINDS.text,
  audio: MP3_NAME,
});

/** The JSON Schema of a page file: every one of its words, and no other key. */
export const PAGE_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: Object.keys(PAGE_WORDS),
  properties: PAGE_WORDS,
});

/**
 * The JSON Schema of what a page reads of a gloss: its sentences, each
 * with its text in a language and the English it renders. A gloss holds
 * more, which other readers take.
 *
 * @param {string} key - The language's key, under which a sentence holds its text, such as `sindarin`
 * @returns {Object} The schema
 */
function glossSchema(key) {
  return {
    type: "object",
    required: ["sentences"],
    properties: {
      sentences: {
        type: "array",
        minItems: 1,
        description: "a list of at least one sentence",
        items: {
          type: "object",
          required: [key, "english"],
          properties: { [key]: KINDS.text, english: KINDS.text },
        },
      },
    },
  };
}

/**
 * Reads a page file.
 *
 * @param {string} file - The JSON file
 * @returns {Object<string, string>} The page's own words: the project and its address, the heading, the introduction, the note on the voice, the voice's name, its address and its credit, the words that introduce the caption in its language, and the reading's name beside the page
 * @throws {Error} When the file cannot be read, is not JSON, leaves a word out, has a key that is none of them or a value of the wrong kind, every problem listed
 */
export function readPageWords(file) {
  return readSettingsFile(file, { required: true, schema: PAGE_SCHEMA });
}

/**
 * Reads a caption from its gloss.
 *
 * @param {string} file - The gloss, a JSON file
 * @param {string} key - The key of the caption's language, under which each sentence holds its text, such as `sindarin`
 * @returns {{text: string, english: string}} The caption in its language and in English: the sentences' values, each joined by one space
 * @throws {Error} When the file cannot be read, is not JSON, or has no sentences, or one without its text in the language or its English, every problem listed
 */
export function readCaption(file, key) {
  const { sentences } = readSettingsFile(file, {
    required: true,
    schema: glossSchema(key),
  });
  return {
    text: sentences.map((sentence) => sentence[key]).join(" "),
    english: sentences.map((sentence) => sentence.english).join(" "),
  };
}

/**
 * A text as HTML shows it: each character HTML reads as markup written as
 * text.
 *
 * @param {string} text - The text
 * @returns {string} The text, to go between tags or in an attribute
 */
export function asHtmlText(text) {
  return text.replace(/[&<>"']/g, (character) => AS_TEXT[character]);
}

/**
 * A page with its values written in: each `{{name}}` gives way to the
 * value of that name, as HTML text.
 *
 * @param {string} page - The page, with a name between `{{` and `}}` where each value goes
 * @param {Object<string, string>} values - The values, by name
 * @returns {string} The page as a browser reads it
 * @throws {Error} When the page asks for a name with no value, or shows no place for a value
 */
export function pageFrom(page, values) {
  const written = new Set();
  const filled = page.replace(PAGE_NAME_MARK, (mark, name) => {
    if (!Object.hasOwn(values, name)) {
      throw new Error(`The page asks for ${mark}, a value it is not given`);
    }
    written.add(name);
    return asHtmlText(values[name]);
  });
  const leftOut = Object.keys(values).filter((name) => !written.has(name));
  if (leftOut.length > 0) {
    throw new Error(
      `The page has no place for ${leftOut.map((name) => `{{${name}}}`).join(", ")}`,
    );
  }
  return filled;
}

/**
 * The page this repo keeps, with its names between `{{` and `}}`.
 *
 * @returns {string} Its path: `assets/listening-page/index.html`, from the repo's top folder
 */
export function pageTemplateFile() {
  return fileURLToPath(
    new URL("../assets/listening-page/index.html", import.meta.url),
  );
}

/**
 * A caption's listening page.
 *
 * @param {Object<string, string>} words - The page's own words, as `readPageWords` gives them
 * @param {{text: string, english: string}} caption - The caption, as `readCaption` gives it
 * @param {{name: string, tag: string, kind: string}} language - The caption's language, as the repo's settings define it (`languageOf`)
 * @returns {string} The page as a browser reads it
 * @throws {Error} When this repo's page and those values do not match
 */
export function listeningPage(words, caption, language) {
  return pageFrom(fs.readFileSync(pageTemplateFile(), "utf8"), {
    project: words.project,
    projectAddress: words.project_address,
    heading: words.heading,
    introduction: words.introduction,
    voiceNote: words.voice_note,
    voice: words.voice,
    voiceAddress: words.voice_address,
    voiceCredit: words.voice_credit,
    language: language.name,
    languageTag: language.tag,
    languageKind: language.kind,
    lead: words.lead,
    text: caption.text,
    english: caption.english,
    audio: words.audio,
  });
}

/**
 * The files of a folder that are not a build's.
 *
 * @param {string} folder - The folder, which need not be there
 * @param {string[]} names - The names of the build's files
 * @returns {string[]} The names of the other files and folders in it
 */
function otherFilesIn(folder, names) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter((name) => !names.includes(name));
}

/**
 * Builds a caption's listening page in a folder: the page, and a copy of
 * the reading beside it, under the name the page file gives it.
 *
 * @param {Object} files - What to build from, and where
 * @param {string} files.pageFile - The page file
 * @param {string} files.glossFile - The caption's gloss
 * @param {string} files.readingFile - The reading, an MP3 file
 * @param {string} files.folder - The folder to build in, made when it is not there
 * @param {{key: string, name: string, tag: string, kind: string}} files.language - The caption's language, as the repo's settings define it (`languageOf`)
 * @returns {string[]} The names of the files written, the page's first
 * @throws {Error} When a file cannot be read or its check refuses it, when the reading is not there, when the folder holds a file that is not the build's, or when this repo's page and the values do not match; nothing is written then
 */
export function buildListeningPage({
  pageFile,
  glossFile,
  readingFile,
  folder,
  language,
}) {
  const words = readPageWords(pageFile);
  const caption = readCaption(glossFile, language.key);
  const page = listeningPage(words, caption, language);
  if (!fs.existsSync(readingFile))
    throw new Error(`There is no reading at ${readingFile}`);
  const names = [PAGE_NAME, words.audio];
  const others = otherFilesIn(folder, names);
  if (others.length > 0) {
    throw new Error(
      `${folder} holds ${others.join(", ")}, which the build does not: name a folder that is new, empty, or holds an earlier build alone`,
    );
  }
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, PAGE_NAME), page);
  fs.copyFileSync(readingFile, path.join(folder, words.audio));
  return names;
}
