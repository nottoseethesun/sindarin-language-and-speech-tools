/**
 * The outside sources the tools read: each file with the address it is
 * fetched from, its size and its SHA-256, and the folder that keeps it.
 * @module lib/outside-sources
 *
 * What: two of the tools read a file the repo does not keep, since others
 * hold rights in it. The lookup reads the data file of Eldamo, a lexicon
 * of Tolkien's languages, and the reading tool speaks with a Piper voice,
 * a neural voice, which is a model's file with its settings in a second
 * file: a voice of Welsh speakers for Sindarin, and a Finnish voice for
 * Quenya, each the language whose sounds Tolkien drew on most for that
 * one. `OUTSIDE_FILES` names one version of each of the five files: its address at one commit of the repository that
 * publishes it, which no later change there alters, with its size and
 * its SHA-256. `tlst-install` (`lib/install.js`) fetches each, with
 * `lib/fetch-outside-sources.js`, into `outside-sources/`
 * in the folder of the user's data (`dataFolder`,
 * `lib/home-folders.js`), which an update of the tools leaves as it is,
 * and refuses a download whose SHA-256 is not the one written here. The
 * lookup and the reading tool take their file from that folder unless
 * they are handed another.
 *
 * A new version is taken by writing here its address, with the commit
 * that holds it, its size and its SHA-256, by writing its version and its
 * size in the manifest that gives its rights, `assets/sindarin/MANIFEST.md`
 * or `assets/quenya/MANIFEST.md`, and by writing its address in the `curl`
 * lines of `docs/install-manually.md`; `test/fetch-outside-sources.test.js`
 * holds the three together.
 *
 * Fit: the fetch (`lib/fetch-outside-sources.js`), which `tlst-install`
 * runs, reads the list, and the command lines of the
 * lookup and of the reading tool read the path of their file. The module
 * reads no file as it loads.
 */

import fs from "node:fs";
import path from "node:path";
import { dataFolder } from "./home-folders.js";

/**
 * One file of an outside source.
 *
 * @typedef {Object} OutsideFile
 * @property {string} name - Its name in the folder that keeps it
 * @property {string} [version] - The version of its source, where the source numbers its versions
 * @property {string} from - The service that serves it, as a message names it
 * @property {string} url - Its address, at one commit of the repository that publishes it
 * @property {number} bytes - Its size, in bytes
 * @property {string} sha256 - Its SHA-256, in hex
 */

/** The commit of Eldamo's repository on GitHub that holds its data file. */
const ELDAMO_COMMIT = "35c48268993dcab6365c731d7b04883f3166a644";

/** The commit of the repository of Piper's voices on Hugging Face that the voice is taken at. */
const PIPER_VOICES_COMMIT = "787e2bde51f316fdd6727dbe37b765f37c766413";

/** The address of the repository's files at that commit. */
const PIPER_VOICES = `https://huggingface.co/rhasspy/piper-voices/resolve/${PIPER_VOICES_COMMIT}`;

/** The address of the Welsh voice's folder at that commit. */
const WELSH_VOICE_FOLDER = `${PIPER_VOICES}/cy/cy_GB/bu_tts/medium`;

/** The address of the Finnish voice's folder at that commit. */
const FINNISH_VOICE_FOLDER = `${PIPER_VOICES}/fi/fi_FI/harri/medium`;

/**
 * The files the fetch fetches, by what each is: the lexicon, and
 * for each language that has a reading, under the language's key and
 * `Voice`, its voice and the voice's settings, whose name is the voice's
 * with `.json` after it, as Piper names them.
 *
 * @type {Object<string, OutsideFile>}
 */
export const OUTSIDE_FILES = Object.freeze({
  lexicon: Object.freeze({
    name: "eldamo-data.xml",
    version: "0.8.14",
    from: "GitHub",
    url: `https://raw.githubusercontent.com/pfstrack/eldamo/${ELDAMO_COMMIT}/src/data/eldamo-data.xml`,
    bytes: 30724303,
    sha256: "5f35fdd3a51a7a0f2f055cf7ae740413885e668c92f7370f320795dafec3fa85",
  }),
  sindarinVoice: Object.freeze({
    name: "cy_GB-bu_tts-medium.onnx",
    from: "Hugging Face",
    url: `${WELSH_VOICE_FOLDER}/cy_GB-bu_tts-medium.onnx`,
    bytes: 77061326,
    sha256: "411b513cd35975b4248cbaa8e3e5a9d9a3b8db6b77680b821e37b75d984be329",
  }),
  sindarinVoiceSettings: Object.freeze({
    name: "cy_GB-bu_tts-medium.onnx.json",
    from: "Hugging Face",
    url: `${WELSH_VOICE_FOLDER}/cy_GB-bu_tts-medium.onnx.json`,
    bytes: 5145,
    sha256: "c318e3b8700b8eb4ed5deb276872b036dcb67e2882cc8dfb2d59d4a64018b285",
  }),
  quenyaVoice: Object.freeze({
    name: "fi_FI-harri-medium.onnx",
    from: "Hugging Face",
    url: `${FINNISH_VOICE_FOLDER}/fi_FI-harri-medium.onnx`,
    bytes: 63221984,
    sha256: "315cd970fc5e3dbae98998cbe9926527196c0a3ebdc7e02e21bd9e7325fd085b",
  }),
  quenyaVoiceSettings: Object.freeze({
    name: "fi_FI-harri-medium.onnx.json",
    from: "Hugging Face",
    url: `${FINNISH_VOICE_FOLDER}/fi_FI-harri-medium.onnx.json`,
    bytes: 6079,
    sha256: "716ad6fd8cadcdf2f926e76d6f5ce757a93a3fe55e78077319006ea27e60777f",
  }),
});

/** The folder that keeps the fetched files, in the folder of the user's data. */
export const OUTSIDE_FOLDER = "outside-sources";

/**
 * The folder that keeps the fetched files.
 *
 * @returns {string} Its path: `OUTSIDE_FOLDER` in the folder of the user's data (`dataFolder`)
 */
export function outsideFolder() {
  return path.join(dataFolder(), OUTSIDE_FOLDER);
}

/**
 * The voice the fetch fetches for a language's readings.
 *
 * @param {{key: string, name: string}} language - The language, as the repo's settings define it
 * @returns {OutsideFile} The voice's file
 * @throws {Error} When no voice is pinned for the language
 */
export function voiceOf(language) {
  const voice = OUTSIDE_FILES[`${language.key}Voice`];
  if (voice !== undefined) return voice;
  throw new Error(
    `No voice is pinned for ${language.name}: lib/outside-sources.js pins none, and --voice names one`,
  );
}

/**
 * Where the fetch keeps a file.
 *
 * @param {OutsideFile} file - The file
 * @returns {string} Its path in the folder that keeps the fetched files
 */
export function keptPath(file) {
  return path.join(outsideFolder(), file.name);
}

/**
 * The path of an outside file a tool is to read, once a file is there.
 *
 * @param {string} file - The path
 * @param {string} flag - The tool's option that names another file, such as `--voice`
 * @returns {string} The path
 * @throws {Error} When no file is there, naming the command that fetches one and the option
 */
export function outsideFileAt(file, flag) {
  if (fs.existsSync(file)) return file;
  throw new Error(
    `There is no file ${file}: tlst-install, or npm run tlst-install in a clone of the repo, fetches the copy this repo pins, and ${flag} names another.`,
  );
}
