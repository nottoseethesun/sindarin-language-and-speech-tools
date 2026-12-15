/**
 * Fetches the outside sources the tools read, each checked against the
 * SHA-256 this repo pins: the command line of `fetch-outside-sources`.
 * @module lib/fetch-outside-sources
 *
 * What: the lookup reads Eldamo's data file, and the reading tool a
 * Piper voice with its settings, one for each language it reads: five
 * files the repo does not keep, since others hold rights in them.
 * `runFetchOutsideSources` puts each in `outside-sources/` in the folder
 * of the user's data (`lib/home-folders.js`), where those
 * tools look for it. It keeps a file that is already there with the SHA-256
 * `lib/outside-sources.js` writes for it, and downloads any other from
 * the address written there, refusing a download whose size or SHA-256
 * differs. When one file fails it goes on to the next, and it exits with
 * 1 when any failed.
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
 * - The command line is declared here, with commander, rather than in its
 *   start file, so that the tests run it with a stand-in for Node's
 *   fetch, stand-in files and a folder of their own, and ask nothing
 *   outside the computer.
 *
 * Fit: `bin/end-user/fetch-outside-sources.js` is its start file, the
 * package's bin `fetch-outside-sources`, which
 * `npm run fetch-outside-sources` runs in a clone of the repo.
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Command, CommanderError } from "commander";
import { messageOf } from "./message-of.js";
import { fetchWithinTimeLimit } from "./time-limited-fetch.js";
import { OUTSIDE_FILES, outsideFolder } from "./outside-sources.js";

/** How long one download may take, in milliseconds, before it is stopped. */
export const DOWNLOAD_LIMIT_MS = 1_800_000;

/**
 * What the help says after the options.
 *
 * @param {import('./outside-sources.js').OutsideFile[]} files - The files the command fetches
 * @param {string} folder - The folder that keeps them
 * @param {number} limitMs - How long a download may take
 * @returns {string} The text
 */
function helpAfter(files, folder, limitMs) {
  const bytes = files.reduce((sum, file) => sum + file.bytes, 0);
  return `
The repo keeps no copy of the outside sources its tools read, since others
hold rights in them: the data file of Eldamo, a lexicon of Tolkien's
languages, which the lookup reads, and the Piper voices that the reading
tool speaks with, each with its settings: one of Welsh speakers, for
Sindarin, and a Finnish one, for Quenya. This command
fetches them, ${sizeInWords(bytes)} in all, into ${folder},
where those tools look for them, and which an update of the tools leaves
as it is: a folder in the one $XDG_DATA_HOME names, or in ~/.local/share
when that is unset, empty or no absolute path. Each file
comes from the address lib/outside-sources.js writes for it, at one
commit of the repository that publishes it, and is refused unless its
size and its SHA-256 are those written there. A file already in the
folder with that SHA-256 is kept, and any other is fetched again. A
download that is not complete within ${limitMs / 60_000} minutes is stopped and counted as
failed. The repo's assets/sindarin/MANIFEST.md, at
https://github.com/nottoseethesun/tolkien-language-and-speech-tools/blob/main/assets/sindarin/MANIFEST.md,
gives each source's version and rights.

Examples:
  Fetch the lexicon, the voices and the voices' settings, or check the
  copies already fetched:
    $ fetch-outside-sources
  The same, from a clone of the repo:
    $ npm run fetch-outside-sources

Exit codes:
  0  every file is in the folder, with the SHA-256 written for it
  1  an argument or an option the command does not take, a download that
     failed, or a file whose size or SHA-256 differs`;
}

/**
 * A size in words: in megabytes, of a million bytes each, from one
 * megabyte up, and in bytes below.
 *
 * @param {number} bytes - The size, in bytes
 * @returns {string} The size, such as `77 megabytes`
 */
function sizeInWords(bytes) {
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
function keptFileMatches(filePath, file) {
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
 * Runs the command line of `fetch-outside-sources`, declared with
 * commander.
 *
 * @param {string[]} argv - The arguments, as `process.argv`
 * @param {Object} [options] - What it uses, for tests
 * @param {function(string, Object): Promise<Response>} [options.fetch] - Does a download
 * @param {import('./outside-sources.js').OutsideFile[]} [options.files] - The files to fetch
 * @param {string} [options.folder] - The folder that keeps them
 * @param {number} [options.limitMs] - How long a download may take
 * @param {{write: function(string): void}} [options.stdout] - Takes what it prints
 * @param {{write: function(string): void}} [options.stderr] - Takes its messages
 * @returns {Promise<number>} The exit code
 */
export async function runFetchOutsideSources(
  argv,
  {
    fetch = globalThis.fetch,
    files = Object.values(OUTSIDE_FILES),
    folder = outsideFolder(),
    limitMs = DOWNLOAD_LIMIT_MS,
    stdout = process.stdout,
    stderr = process.stderr,
  } = {},
) {
  let exitCode = 0;
  const program = new Command()
    .name("fetch-outside-sources")
    .description(
      "Fetches the outside sources the tools read, which the repo does not keep: Eldamo's data file, for the lookup, and the Piper voices, each with its settings, for the reading tool. Each is checked against the SHA-256 this repo pins.",
    )
    .allowExcessArguments(false)
    .exitOverride()
    .configureOutput({
      writeOut: (text) => stdout.write(text),
      writeErr: (text) => stderr.write(text),
    })
    .addHelpText("after", helpAfter(files, folder, limitMs))
    .action(async () => {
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
          stdout.write(
            `${filePath}: fetched, with the SHA-256 written for it\n`,
          );
        } catch (error) {
          stderr.write(`${messageOf(error)}\n`);
          exitCode = 1;
        }
      }
    });
  try {
    await program.parseAsync(argv);
  } catch (thrown) {
    if (thrown instanceof CommanderError) return thrown.exitCode;
    throw thrown;
  }
  return exitCode;
}
