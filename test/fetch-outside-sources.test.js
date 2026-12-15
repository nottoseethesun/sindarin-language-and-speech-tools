/**
 * Tests of the fetch of the outside sources: `fetchOutsideSources`, in
 * `lib/fetch-outside-sources.js`, which `tlst-install` runs, and
 * `lib/outside-sources.js`, the files the repo pins and where they are
 * kept, with the steps of `docs/install-manually.md` that download them
 * by hand.
 * @module test/fetch-outside-sources.test
 *
 * The tests ask nothing outside the computer: a stand-in fetch serves
 * stand-in files made here, with the SHA-256 of each worked out here, and
 * the fetch keeps them in temp folders of the test's own. No test
 * downloads a file the repo pins.
 */

import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchOutsideSources } from "../lib/fetch-outside-sources.js";
import { TOOLS_FOLDER, dataFolder } from "../lib/home-folders.js";
import {
  OUTSIDE_FILES,
  OUTSIDE_FOLDER,
  keptPath,
  outsideFileAt,
  outsideFolder,
  voiceOf,
} from "../lib/outside-sources.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The manifest that gives the lexicon's and the Welsh voice's version and rights. */
const MANIFEST = "assets/sindarin/MANIFEST.md";

/** The manifest that gives the Finnish voice's version and rights. */
const QUENYA_MANIFEST = "assets/quenya/MANIFEST.md";

/** The doc that gives the steps that install by hand what `tlst-install` installs. */
const INSTALL_MANUALLY = "docs/install-manually.md";

/** The temp folders made and not yet removed. */
const tempFolders = [];

after(() => {
  for (const folder of tempFolders.splice(0))
    fs.rmSync(folder, { recursive: true, force: true });
});

/**
 * A folder for a run's files, in a temp folder of its own, not yet made,
 * as `outside-sources/` is not in a new clone.
 *
 * @returns {string} The folder's path
 */
function newFolder() {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "fetch-outside-sources-"));
  tempFolders.push(top);
  return path.join(top, OUTSIDE_FOLDER);
}

/**
 * The pins of a stand-in file: its address, its size and its SHA-256.
 *
 * @param {string} name - Its name
 * @param {string} text - What it holds
 * @returns {import('../lib/outside-sources.js').OutsideFile} Its pins
 */
function pinsOf(name, text) {
  const bytes = Buffer.from(text);
  return Object.freeze({
    name,
    from: "the stand-in",
    url: `https://stand-in.example/${name}`,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}

/** What each stand-in file holds, by its name. */
const TEXTS = Object.freeze({
  "lexicon.xml": '<word-data version="0.0.0"/>\n',
  "voice.onnx": "a stand-in voice",
  "voice.onnx.json": '{"audio":{"sample_rate":22050}}',
});

/** The stand-in files' pins, in the order they are fetched. */
const FILES = Object.freeze(
  Object.entries(TEXTS).map(([name, text]) => pinsOf(name, text)),
);

/** The stand-in files, served at their addresses. */
const SERVED = Object.freeze(
  Object.fromEntries(
    FILES.map((file) => [file.url, Buffer.from(TEXTS[file.name])]),
  ),
);

/**
 * A fetch that serves bytes by url, and 404 for any other, keeping the
 * urls asked for in its `requests` array; it gives up when the request's
 * signal aborts, as Node's fetch does.
 *
 * @param {Object<string, Buffer>} served - The bytes, by url
 * @returns {function(string, Object): Promise<Response>} The fetch
 */
function serving(served) {
  const requests = [];
  const fetch = async (url, init = {}) => {
    init.signal?.throwIfAborted();
    requests.push(url);
    return Object.hasOwn(served, url)
      ? new Response(served[url], { status: 200 })
      : new Response("Not found", { status: 404 });
  };
  fetch.requests = requests;
  return fetch;
}

/**
 * A fetch that never answers, and gives up when the request's signal
 * aborts. `AbortSignal.timeout`'s timer keeps no process alive, as an
 * open socket would, so it holds an interval until the abort.
 *
 * @param {string} url - The url asked for
 * @param {{signal: AbortSignal}} init - The request's options
 * @returns {Promise<Response>} A promise that rejects at the abort
 */
function stalled(url, init) {
  return new Promise((resolve, reject) => {
    const openSocket = setInterval(() => {}, 1000);
    init.signal.addEventListener("abort", () => {
      clearInterval(openSocket);
      reject(init.signal.reason);
    });
  });
}

/**
 * Something that takes what a run writes, and keeps it as text.
 *
 * @returns {{text: string, write: function(string): void}} The taker
 */
function taker() {
  return {
    text: "",
    write(chunk) {
      this.text += chunk;
    },
  };
}

/**
 * Runs the fetch on the stand-in files, unless others are given.
 *
 * @param {Object} options - What the run uses: at least `fetch` and `folder`
 * @returns {Promise<{everyFile: boolean, stdout: string, stderr: string}>} Whether every file is there, and what it wrote
 */
async function run(options) {
  const stdout = taker();
  const stderr = taker();
  const everyFile = await fetchOutsideSources({
    files: FILES,
    limitMs: 1000,
    stdout,
    stderr,
    ...options,
  });
  return { everyFile, stdout: stdout.text, stderr: stderr.text };
}

/**
 * The lines a run prints for files, each line said of one file.
 *
 * @param {string} folder - The folder that keeps the files
 * @param {Array<[string, string]>} said - A file's name, and what is said of it, in order
 * @returns {string} The lines
 */
function lines(folder, said) {
  return said
    .map(([name, words]) => `${path.join(folder, name)}: ${words}\n`)
    .join("");
}

/** What a run says of a file it kept. */
const KEPT = "already there, with the SHA-256 written for it";

/** What a run says of a file it fetched. */
const FETCHED = "fetched, with the SHA-256 written for it";

describe("the fetch of the outside sources", () => {
  it("fetches each file into a folder it makes, checks its SHA-256 and keeps it, and a later run keeps the files and asks for nothing", async () => {
    const fetch = serving(SERVED);
    const folder = newFolder();
    assert.deepEqual(await run({ fetch, folder }), {
      everyFile: true,
      stdout: lines(folder, [
        ["lexicon.xml", "fetching 29 bytes from the stand-in"],
        ["lexicon.xml", FETCHED],
        ["voice.onnx", "fetching 16 bytes from the stand-in"],
        ["voice.onnx", FETCHED],
        ["voice.onnx.json", "fetching 31 bytes from the stand-in"],
        ["voice.onnx.json", FETCHED],
      ]),
      stderr: "",
    });
    assert.deepEqual(
      fetch.requests,
      FILES.map((file) => file.url),
    );
    assert.deepEqual(fs.readdirSync(folder).sort(), Object.keys(TEXTS));
    for (const [name, text] of Object.entries(TEXTS))
      assert.equal(fs.readFileSync(path.join(folder, name), "utf8"), text);
    assert.deepEqual(await run({ fetch, folder }), {
      everyFile: true,
      stdout: lines(
        folder,
        FILES.map((file) => [file.name, KEPT]),
      ),
      stderr: "",
    });
    assert.equal(fetch.requests.length, FILES.length);
  });

  it("fetches again a kept file that has changed since it was fetched, and no other", async () => {
    const fetch = serving(SERVED);
    const folder = newFolder();
    await run({ fetch, folder });
    fs.writeFileSync(path.join(folder, "voice.onnx"), "a changed voice");
    const again = await run({ fetch, folder });
    assert.equal(again.everyFile, true);
    assert.equal(
      again.stdout,
      lines(folder, [
        ["lexicon.xml", KEPT],
        ["voice.onnx", "fetching 16 bytes from the stand-in"],
        ["voice.onnx", FETCHED],
        ["voice.onnx.json", KEPT],
      ]),
    );
    assert.deepEqual(fetch.requests.slice(FILES.length), [
      "https://stand-in.example/voice.onnx",
    ]);
    assert.equal(
      fs.readFileSync(path.join(folder, "voice.onnx"), "utf8"),
      TEXTS["voice.onnx"],
    );
  });

  it("refuses a download whose SHA-256 or size is not the one written for it, keeps nothing of it, fetches the other files, and says not every file is there", async () => {
    const [lexicon, voice, settings] = FILES;
    const folder = newFolder();
    const refused = await run({
      fetch: serving({
        ...SERVED,
        [voice.url]: Buffer.from("another voice"),
      }),
      folder,
      files: [lexicon, voice, { ...settings, bytes: settings.bytes + 1 }],
    });
    assert.equal(refused.everyFile, false);
    const [ofVoice, ofSettings, ...rest] = refused.stderr.split("\n");
    assert.match(
      ofVoice,
      /^voice\.onnx is not the file this repo pins: it has 13 bytes and the SHA-256 [0-9a-f]{64}, not the 16 bytes and the SHA-256 [0-9a-f]{64} written in lib\/outside-sources\.js\.$/,
    );
    assert.match(
      ofSettings,
      /^voice\.onnx\.json is not the file this repo pins: it has 31 bytes and the SHA-256 ([0-9a-f]{64}), not the 32 bytes and the SHA-256 \1 written in lib\/outside-sources\.js\.$/,
    );
    assert.deepEqual(rest, [""]);
    assert.deepEqual(fs.readdirSync(folder), ["lexicon.xml"]);
  });

  it("names the address of a download that fails, and the service of one that is not complete in time, making no folder", async () => {
    const folder = newFolder();
    assert.deepEqual(await run({ fetch: serving({}), folder }), {
      everyFile: false,
      stdout: lines(
        folder,
        FILES.map((file) => [
          file.name,
          `fetching ${file.bytes} bytes from the stand-in`,
        ]),
      ),
      stderr: FILES.map(
        (file) => `Could not download ${file.url}: status 404\n`,
      ).join(""),
    });
    const late = await run({
      fetch: stalled,
      folder,
      files: [FILES[0]],
      limitMs: 50,
    });
    assert.equal(late.everyFile, false);
    assert.equal(
      late.stderr,
      "Could not download https://stand-in.example/lexicon.xml: the stand-in gave no answer within 0.05 seconds\n",
    );
    assert.equal(fs.existsSync(folder), false);
  });
});

describe("the files the repo pins", () => {
  it("are Eldamo's data file and, for Sindarin and for Quenya, a Piper voice with its settings, each at one commit of the repository that publishes it, with its size and its SHA-256", () => {
    assert.deepEqual(Object.keys(OUTSIDE_FILES), [
      "lexicon",
      "sindarinVoice",
      "sindarinVoiceSettings",
      "quenyaVoice",
      "quenyaVoiceSettings",
    ]);
    for (const file of Object.values(OUTSIDE_FILES)) {
      assert.match(
        file.url,
        /^https:\/\/(?:raw\.githubusercontent\.com\/pfstrack\/eldamo|huggingface\.co\/rhasspy\/piper-voices\/resolve)\/[0-9a-f]{40}\//,
      );
      assert.equal(path.posix.basename(new URL(file.url).pathname), file.name);
      assert.match(file.sha256, /^[0-9a-f]{64}$/);
      assert.equal(Number.isInteger(file.bytes) && file.bytes > 0, true);
      assert.notEqual(file.from, "");
    }
    for (const language of ["sindarin", "quenya"]) {
      assert.equal(
        OUTSIDE_FILES[`${language}VoiceSettings`].name,
        `${OUTSIDE_FILES[`${language}Voice`].name}.json`,
      );
    }
  });

  it("give each language that has a reading its voice, and name a language that has none", () => {
    assert.equal(
      voiceOf({ key: "sindarin", name: "Sindarin" }).name,
      "cy_GB-bu_tts-medium.onnx",
    );
    assert.equal(
      voiceOf({ key: "quenya", name: "Quenya" }).name,
      "fi_FI-harri-medium.onnx",
    );
    assert.throws(
      () => voiceOf({ key: "telerin", name: "Telerin" }),
      /^Error: No voice is pinned for Telerin: lib\/outside-sources\.js pins none, and --voice names one$/,
    );
  });

  it("are kept in outside-sources/ in the folder of the user's data in the user's home, apart from the repo and from the package npm installs", () => {
    assert.equal(outsideFolder(), path.join(dataFolder(), "outside-sources"));
    assert.equal(
      keptPath(OUTSIDE_FILES.lexicon),
      path.join(dataFolder(), "outside-sources", "eldamo-data.xml"),
    );
    assert.equal(outsideFolder().startsWith(REPO_TOP), false);
  });

  it("are those the manifests name, with the lexicon's version and each large file's size", () => {
    const manifest = fs.readFileSync(path.join(REPO_TOP, MANIFEST), "utf8");
    const megabytes = (file) => Math.round(file.bytes / 1e6);
    const { lexicon, sindarinVoice: voice, quenyaVoice } = OUTSIDE_FILES;
    const quenyaManifest = fs.readFileSync(
      path.join(REPO_TOP, QUENYA_MANIFEST),
      "utf8",
    );
    for (const words of [
      `| \`${path.basename(quenyaVoice.name, ".onnx")}\`, a Piper voice`,
      `, ${megabytes(quenyaVoice)} megabytes |`,
    ])
      assert.equal(quenyaManifest.includes(words), true, `it has "${words}"`);
    for (const words of [
      `| \`${lexicon.name}\`, `,
      `| ${lexicon.version}, as its first lines say |`,
      `about ${megabytes(lexicon)} megabytes`,
      `| \`${path.basename(voice.name, ".onnx")}\`, a Piper voice`,
      `, ${megabytes(voice)} megabytes |`,
    ])
      assert.equal(manifest.includes(words), true, `it has "${words}"`);
  });

  it("are each downloaded from its pinned address, under its name, into the folder the tools read, by the steps of docs/install-manually.md", () => {
    const doc = fs.readFileSync(path.join(REPO_TOP, INSTALL_MANUALLY), "utf8");
    const lines = doc.split("\n");
    assert.deepEqual(
      lines.filter((line) => line.startsWith("curl ")),
      Object.values(OUTSIDE_FILES).map(
        (file) => `curl -fL -o ${file.name} ${file.url}`,
      ),
    );
    const home = path.join(path.sep, "home", "someone");
    assert.equal(
      path.join(dataFolder({}, home), OUTSIDE_FOLDER),
      path.join(home, ".local", "share", TOOLS_FOLDER, OUTSIDE_FOLDER),
    );
    const unix = `~/.local/share/${TOOLS_FOLDER}/${OUTSIDE_FOLDER}`;
    const windows = `"%USERPROFILE%\\.local\\share\\${TOOLS_FOLDER}\\${OUTSIDE_FOLDER}"`;
    for (const line of [
      `mkdir -p ${unix}`,
      `cd ${unix}`,
      `mkdir ${windows}`,
      `cd /d ${windows}`,
    ])
      assert.equal(lines.includes(line), true, `it has "${line}"`);
  });
});

describe("an outside file a tool is to read", () => {
  it("is taken when a file is there, and refused when none is, with the command that fetches it and the option that names another", () => {
    const folder = newFolder();
    fs.mkdirSync(folder);
    const voice = path.join(folder, "voice.onnx");
    fs.writeFileSync(voice, TEXTS["voice.onnx"]);
    assert.equal(outsideFileAt(voice, "--voice"), voice);
    assert.throws(
      () => outsideFileAt(`${voice}.json`, "--voice"),
      /^Error: There is no file .*voice\.onnx\.json: tlst-install, or npm run tlst-install in a clone of the repo, fetches the copy this repo pins, and --voice names another\.$/,
    );
  });
});
