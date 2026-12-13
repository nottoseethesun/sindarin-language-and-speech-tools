/**
 * Tests of the builder of a listening page, the web page that plays the
 * spoken reading of a caption in Sindarin: the reading of a page file and
 * of a caption's gloss, and the writing of a page's values, in
 * `lib/listening-page.js`; the page built from the worked example's
 * files, its player and its reading; and the builder's command line,
 * `bin/end-user/listening-page.js`, run as its user runs it. Each build
 * goes into a temp folder of the test's own.
 * @module test/listening-page.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  asHtmlText,
  buildListeningPage,
  pageFrom,
  pageTemplateFile,
  readCaption,
  readPageWords,
} from "../lib/listening-page.js";
import { OUTSIDE_FILES } from "../lib/outside-sources.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The worked example's files, from the repo's top folder. */
const EXAMPLE = Object.freeze({
  pageFile: "assets/sindarin/caption.page.json",
  glossFile: "assets/sindarin/caption.gloss.json",
  readingFile: "assets/sindarin/caption.reading.mp3",
});

/** The name the worked example's reading takes beside its page. */
const AUDIO_NAME = "readme-banner-caption_sindarin-language.mp3";

/**
 * The worked example's files, each with its whole path, and a folder to
 * build in.
 *
 * @param {string} folder - The folder
 * @returns {{pageFile: string, glossFile: string, readingFile: string, folder: string}} What to build from, and where
 */
function exampleInto(folder) {
  return {
    pageFile: path.join(REPO_TOP, EXAMPLE.pageFile),
    glossFile: path.join(REPO_TOP, EXAMPLE.glossFile),
    readingFile: path.join(REPO_TOP, EXAMPLE.readingFile),
    folder,
  };
}

/**
 * Runs the builder's command line from the repo's top folder.
 *
 * @param {string[]} args - Its arguments
 * @returns {{status: number, stdout: string, stderr: string}} How it ended and what it printed
 */
function runBuilder(args) {
  return spawnSync(
    process.execPath,
    ["bin/end-user/listening-page.js", ...args],
    { cwd: REPO_TOP, encoding: "utf8" },
  );
}

/**
 * The builder's options for the worked example's files and a folder.
 *
 * @param {string} folder - The folder to build in
 * @returns {string[]} The options
 */
function exampleOptions(folder) {
  return [
    ...["--page", EXAMPLE.pageFile],
    ...["--gloss", EXAMPLE.glossFile],
    ...["--reading", EXAMPLE.readingFile],
    ...["--out", folder],
  ];
}

describe("a page's values", () => {
  it("are written in place of their names, as often as a name stands, with the characters HTML reads as markup written as text", () => {
    assert.equal(
      pageFrom(
        '<title>{{project}}</title><h1>{{heading}}</h1><a href="{{audio}}">{{project}}</a>',
        { project: "A & B", heading: `Tom's "<b>"`, audio: "a.mp3" },
      ),
      '<title>A &amp; B</title><h1>Tom&#39;s &quot;&lt;b&gt;&quot;</h1><a href="a.mp3">A &amp; B</a>',
    );
    assert.equal(asHtmlText("Thrór's Map"), "Thrór&#39;s Map");
  });

  it("stop the build when the page asks for one it is not given, and when it has no place for one", () => {
    assert.throws(
      () => pageFrom("<h1>{{title}}</h1>", {}),
      /asks for \{\{title\}\}, a value it is not given/,
    );
    assert.throws(
      () => pageFrom("<h1>{{heading}}</h1>", { heading: "A", audio: "a.mp3" }),
      /has no place for \{\{audio\}\}/,
    );
  });
});

describe("a page file and a gloss", () => {
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "listening-page-files-"));
  });

  after(() => fs.rmSync(folder, { recursive: true, force: true }));

  /**
   * Writes a JSON file in the test's folder.
   *
   * @param {string} name - Its name
   * @param {object} holds - What it holds
   * @returns {string} Its path
   */
  function written(name, holds) {
    const file = path.join(folder, name);
    fs.writeFileSync(file, JSON.stringify(holds));
    return file;
  }

  it("give the worked example's page its own words, and its caption in Sindarin and in English, each sentence after the last", () => {
    const words = readPageWords(path.join(REPO_TOP, EXAMPLE.pageFile));
    assert.equal(words.project, "PulseChain Validator Analytics");
    assert.equal(words.audio, AUDIO_NAME);
    assert.equal(Object.keys(words).length, 7);
    const caption = readCaption(path.join(REPO_TOP, EXAMPLE.glossFile));
    assert.match(caption.sindarin, /^Elrond bo i dalan .* tîw PulseChain\.$/);
    assert.match(caption.sindarin, / garalluin\. Rî gelebrin /);
    assert.match(caption.english, /^Elrond stands .* PulseChain's data\.$/);
    assert.match(caption.english, / full moon, with waterfalls /);
  });

  it("are refused, with each problem named: a page file that leaves a word out, has one of the wrong kind or has a key that is none of them, and a gloss with no sentences or a sentence without its English", () => {
    const words = {
      ...readPageWords(path.join(REPO_TOP, EXAMPLE.pageFile)),
      project_address: "github.com/a/b",
      audio: "sounds/reading.mp3",
      colour: "blue",
    };
    delete words.heading;
    assert.throws(
      () => readPageWords(written("bad.page.json", words)),
      ({ message }) =>
        /project_address must be an http or https url/.test(message) &&
        /audio must be the name of an MP3 file, with no folder/.test(message) &&
        /colour/.test(message) &&
        /heading is missing/.test(message),
    );
    assert.throws(
      () => readPageWords(path.join(folder, "none.page.json")),
      /none\.page\.json/,
    );
    assert.throws(
      () => readCaption(written("empty.gloss.json", { sentences: [] })),
      /sentences/,
    );
    assert.throws(
      () =>
        readCaption(
          written("half.gloss.json", { sentences: [{ sindarin: "Mae." }] }),
        ),
      /english is missing/,
    );
  });
});

describe("the worked example's listening page", () => {
  /** A temp folder of the test's own, and the page built in a new folder inside it. */
  let folder;
  let built;
  let names;
  let page;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "listening-page-"));
    built = path.join(folder, "built");
    names = buildListeningPage(exampleInto(built));
    page = fs.readFileSync(path.join(built, "index.html"), "utf8");
  });

  after(() => fs.rmSync(folder, { recursive: true, force: true }));

  it("is the page and the reading, under the name the page file gives it, in a folder made for them", () => {
    assert.deepEqual(names, ["index.html", AUDIO_NAME]);
    assert.deepEqual(fs.readdirSync(built).sort(), [...names].sort());
    assert.equal(
      fs
        .readFileSync(path.join(built, AUDIO_NAME))
        .equals(fs.readFileSync(path.join(REPO_TOP, EXAMPLE.readingFile))),
      true,
      "the reading beside the page is the worked example's",
    );
  });

  it("has one player, with its controls, which plays the reading when its play button is pressed and not before", () => {
    assert.equal(page.split("<audio").length, 2);
    const player = /<audio\b[^>]*>/.exec(page)[0];
    assert.match(player, /\scontrols\s/);
    assert.equal(player.includes(` src="${AUDIO_NAME}"`), true);
    assert.doesNotMatch(page, /autoplay/);
    assert.doesNotMatch(page, /<script/);
  });

  it("shows the page file's words and the caption: the heading, the introduction with a link to the project, the note on the voice, the Sindarin marked as Sindarin, and the English", () => {
    const words = readPageWords(path.join(REPO_TOP, EXAMPLE.pageFile));
    const caption = readCaption(path.join(REPO_TOP, EXAMPLE.glossFile));
    for (const shown of [
      `<title>The banner's caption in Sindarin | ${words.project}</title>`,
      `<h1>${asHtmlText(words.heading)}</h1>`,
      `${asHtmlText(words.introduction)} See the banner in`,
      `<a href="${words.project_address}">the README of ${words.project}</a>`,
      asHtmlText(words.voice_note),
      `<a href="${AUDIO_NAME}" download>Download the reading</a>`,
      `<p>${asHtmlText(words.sindarin_lead)}</p>`,
      ` lang="sjn">${asHtmlText(caption.sindarin)}</p>`,
      `<p>${asHtmlText(caption.english)}</p>`,
    ])
      assert.equal(page.includes(shown), true, `it has ${shown}`);
    assert.doesNotMatch(page, /\{\{/);
  });

  it("names the Sindarin as the words of what the player plays", () => {
    const details = / aria-details="([\w-]+)"/.exec(page);
    assert.notEqual(details, null);
    assert.equal(page.includes(` id="${details[1]}" lang="sjn">`), true);
  });

  it("credits the voice the repo pins, and names the repo it was built by", () => {
    const voice = path.basename(OUTSIDE_FILES.voice.name, ".onnx");
    const template = fs.readFileSync(pageTemplateFile(), "utf8");
    assert.equal(template.includes(`><code>${voice}</code></a`), true);
    const { name } = JSON.parse(
      fs.readFileSync(path.join(REPO_TOP, "package.json"), "utf8"),
    );
    assert.equal(page.includes(`>${name}</a`), true);
    assert.equal(
      page.includes(`href="https://github.com/nottoseethesun/${name}"`),
      true,
    );
  });

  it("is built again over an earlier build", () => {
    assert.deepEqual(buildListeningPage(exampleInto(built)), names);
  });

  it("is refused a folder that holds another file, and a reading that is not there, with nothing written", () => {
    const other = path.join(folder, "other");
    fs.mkdirSync(other);
    fs.writeFileSync(path.join(other, "notes.txt"), "notes");
    assert.throws(
      () => buildListeningPage(exampleInto(other)),
      /holds notes\.txt, which the build does not/,
    );
    assert.deepEqual(fs.readdirSync(other), ["notes.txt"]);
    const unread = path.join(folder, "unread");
    assert.throws(
      () =>
        buildListeningPage({
          ...exampleInto(unread),
          readingFile: path.join(folder, "none.mp3"),
        }),
      /There is no reading at .*none\.mp3/,
    );
    assert.equal(fs.existsSync(unread), false);
  });
});

describe("the page builder's command line", () => {
  /** A temp folder of the test's own. */
  let folder;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "listening-page-cli-"));
  });

  after(() => fs.rmSync(folder, { recursive: true, force: true }));

  it("builds the page in the folder named and prints each file, with exit code 0", () => {
    const built = path.join(folder, "built");
    const { status, stdout, stderr } = runBuilder(exampleOptions(built));
    assert.equal(stderr, "");
    assert.equal(status, 0);
    assert.deepEqual(stdout.trim().split("\n"), [
      path.join(built, "index.html"),
      path.join(built, AUDIO_NAME),
    ]);
    assert.deepEqual(fs.readdirSync(built).sort(), ["index.html", AUDIO_NAME]);
  });

  it("ends with exit code 1, and says why, for a folder that holds another file and for a page file that is not there", () => {
    const other = path.join(folder, "other");
    fs.mkdirSync(other);
    fs.writeFileSync(path.join(other, "notes.txt"), "notes");
    const mixed = runBuilder(exampleOptions(other));
    assert.equal(mixed.status, 1);
    assert.equal(mixed.stdout, "");
    assert.match(mixed.stderr, /^Error: .*holds notes\.txt/);
    const none = runBuilder([
      ...exampleOptions(path.join(folder, "unbuilt")),
      ...["--page", "assets/sindarin/none.page.json"],
    ]);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /^Error: .*none\.page\.json/);
    assert.equal(fs.existsSync(path.join(folder, "unbuilt")), false);
  });

  it("ends with exit code 1 when an option it needs is left out", () => {
    const { status, stderr } = runBuilder(["--page", EXAMPLE.pageFile]);
    assert.equal(status, 1);
    assert.match(stderr, /required option '--gloss <file>' not specified/);
  });
});
