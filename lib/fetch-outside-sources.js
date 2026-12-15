/**
 * Fetches the outside sources the tools read, each checked against the
 * SHA-256 this repo pins.
 * @module lib/fetch-outside-sources
 *
 * What: the lookup reads Eldamo's data file, and the reading tool a
 * Piper voice with its settings, one for each language it reads: five
 * files the repo does not keep, since others hold rights in them.
 * `fetchOutsideSources` puts each in `outside-sources/` in the folder
 * of the user's data (`lib/home-folders.js`), where those
 * tools look for it. It keeps a file that is already there with the SHA-256
 * `lib/outside-sources.js` writes for it, and downloads any other from
 * the address written there, refusing a download whose size or SHA-256
 * differs. When one file fails it goes on to the next, and it says whether
 * every file is there.
 *
 * How:
 *
 * - A download goes through the repo's time-limited fetch
 *   (`lib/time-limited-fetch.js`),
 *   which reads the whole answer within `DOWNLOAD_LIMIT_MS` or stops it
 *   and names the service. A download whose status is not 200 is named
 *   with its address.
 * - A file is written beside its final name and then renamed, so a run
 *   that stops halfway leaves nothing a tool would read.
 * - Node's fetch, the files, the folder and the time limit are its
 *   arguments, so that the tests run it with a stand-in for Node's fetch,
 *   stand-in files and a folder of their own, and ask nothing outside the
 *   computer.
 *
 * Fit: `tlst-install` (`lib/install.js`) runs it, once the user says yes.
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { messageOf } from "./message-of.js";
import { fetchWithinTimeLimit } from "./time-limited-fetch.js";

/** How long one download may take, in milliseconds, before it is stopped. */
export const DOWNLOAD_LIMIT_MS = 1_800_000;

/**
 * A size in words: in megabytes, of a million bytes each, from one
 * megabyte up, and in bytes below.
 *
 * @param {number} bytes - The size, in bytes
 * @returns {string} The size, such as `77 megabytes`
 */
export function sizeInWords(bytes) {
  return bytes >= 1e6
    ? `${Math.round(bytes / 1e6)} megabytes`
    : `${bytes} bytes`;
}

/**
 * The SHA-256 of some bytes.
 *
 * @param {Uint8Array} bytes - The bytes
 * @returns {string} Their checksum, in hex
 */
function sha256Of(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Whether a kept file is the one pinned: a file whose SHA-256 is the one
 * written for it.
 *
 * @param {string} filePath - The file's path
 * @param {import('./outside-sources.js').OutsideFile} file - The file's pins
 * @returns {boolean} Whether it is
 */
export function keptFileMatches(filePath, file) {
  return (
    fs.existsSync(filePath) &&
    sha256Of(fs.readFileSync(filePath)) === file.sha256
  );
}

/**
 * Downloads a file and checks its size and its SHA-256.
 *
 * @param {import('./outside-sources.js').OutsideFile} file - The file's pins
 * @param {function(string, Object): Promise<Response>} fetch - Does the download
 * @param {number} limitMs - How long the download may take
 * @returns {Promise<Buffer>} The file's bytes
 * @throws {Error} When the download fails, or its size or SHA-256 differs
 */
async function downloadFile(file, fetch, limitMs) {
  let response;
  try {
    response = await fetchWithinTimeLimit(
      file.url,
      {},
      { timeoutMs: limitMs, name: file.from, fetch },
    );
  } catch (error) {
    throw new Error(`Could not download ${file.url}: ${messageOf(error)}`, {
      cause: error,
    });
  }
  if (response.status !== 200) {
    throw new Error(
      `Could not download ${file.url}: status ${response.status}`,
    );
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const sha256 = sha256Of(bytes);
  if (sha256 !== file.sha256 || bytes.length !== file.bytes) {
    throw new Error(
      `${file.name} is not the file this repo pins: it has ${bytes.length} bytes and the SHA-256 ${sha256}, not the ${file.bytes} bytes and the SHA-256 ${file.sha256} written in lib/outside-sources.js.`,
    );
  }
  return bytes;
}

/**
 * Downloads a file, checks it, and keeps it in a folder.
 *
 * @param {Object} options - What and how
 * @param {import('./outside-sources.js').OutsideFile} options.file - The file's pins
 * @param {string} options.folder - The folder that keeps it, made when it is not there
 * @param {function(string, Object): Promise<Response>} options.fetch - Does the download
 * @param {number} options.limitMs - How long the download may take
 * @returns {Promise<string>} The path of the file kept
 * @throws {Error} When the download fails, or its size or SHA-256 differs
 */
async function fetchFile({ file, folder, fetch, limitMs }) {
  const bytes = await downloadFile(file, fetch, limitMs);
  fs.mkdirSync(folder, { recursive: true });
  const filePath = path.join(folder, file.name);
  const partPath = `${filePath}.${process.pid}.part`;
  fs.writeFileSync(partPath, bytes);
  fs.renameSync(partPath, filePath);
  return filePath;
}

/**
 * Fetches each file the folder does not keep with the SHA-256 written for
 * it, and says, a line each, what it did. A file that fails does not stop
 * the others.
 *
 * @param {Object} options - What it fetches, and with what
 * @param {function(string, Object): Promise<Response>} options.fetch - Does a download
 * @param {import('./outside-sources.js').OutsideFile[]} options.files - The files to fetch
 * @param {string} options.folder - The folder that keeps them, made when it is not there
 * @param {number} options.limitMs - How long a download may take
 * @param {{write: function(string): void}} options.stdout - Takes what it says of each file
 * @param {{write: function(string): void}} options.stderr - Takes its messages
 * @returns {Promise<boolean>} Whether every file is in the folder, with the SHA-256 written for it
 */
export async function fetchOutsideSources({
  fetch,
  files,
  folder,
  limitMs,
  stdout,
  stderr,
}) {
  let everyFile = true;
  for (const file of files) {
    const filePath = path.join(folder, file.name);
    try {
      if (keptFileMatches(filePath, file)) {
        stdout.write(
          `${filePath}: already there, with the SHA-256 written for it\n`,
        );
        continue;
      }
      stdout.write(
        `${filePath}: fetching ${sizeInWords(file.bytes)} from ${file.from}\n`,
      );
      await fetchFile({ file, folder, fetch, limitMs });
      stdout.write(`${filePath}: fetched, with the SHA-256 written for it\n`);
    } catch (error) {
      stderr.write(`${messageOf(error)}\n`);
      everyFile = false;
    }
  }
  return everyFile;
}
