/**
 * Tests that hold the README's banner to itself and to what is made from
 * it: its picture is a file the repo keeps; the caption beneath the
 * picture, in English and then in Quenya, is the picture's alt text, so
 * that a reader who cannot see the picture is told what one who can is
 * told; the caption keeps its two references; it is the caption of the
 * Quenya worked example, in `assets/quenya/`; and the link beneath it
 * opens the repo's site on GitHub Pages, whose page, built from that
 * example's files, shows the same caption.
 * @module test/readme-banner-caption.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { languageOf, readShippedSettings } from "../lib/languages.js";
import {
  asHtmlText,
  buildListeningPage,
  readCaption,
  readPageWords,
} from "../lib/listening-page.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The Quenya worked example's files, from the repo's top folder. */
const EXAMPLE = Object.freeze({
  pageFile: "assets/quenya/caption.page.json",
  glossFile: "assets/quenya/caption.gloss.json",
  readingFile: "assets/quenya/caption.reading.mp3",
});

/** The address GitHub Pages serves this repo's site at. */
const PAGES_SITE =
  "https://nottoseethesun.github.io/tolkien-language-and-speech-tools/";

/** A Markdown image in a paragraph of its own: its alt text, file and title. */
const IMAGE_LINE = /^!\[(.*)\]\((\S+) "[^"]*"\)$/;

/** A Markdown paragraph in italics: its words. */
const ITALIC_LINE = /^\*(.*)\*$/;

/** A Markdown link: its words, which are what a reader sees of it, and its address. */
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * A file of the Quenya worked example, by its whole path.
 *
 * @param {string} file - The file, from the repo's top folder
 * @returns {string} Its path
 */
function inRepo(file) {
  return path.join(REPO_TOP, file);
}

/**
 * The README's banner: the picture's alt text and file, the caption's two
 * paragraphs beneath it, each with a link given as its words, and the
 * link beneath the caption.
 *
 * @returns {{alt: string, file: string, written: string[], english: string, quenya: string, linkWords: string, linkAddress: string}} The banner; `written` is the two paragraphs as their Markdown writes them
 */
function banner() {
  const paragraphs = fs
    .readFileSync(inRepo("README.md"), "utf8")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim());
  const at = paragraphs.findIndex((paragraph) => IMAGE_LINE.test(paragraph));
  assert.notEqual(at, -1, "the README has a picture in a paragraph of its own");
  const [, alt, file] = IMAGE_LINE.exec(paragraphs[at]);
  const written = [paragraphs[at + 1], paragraphs[at + 2]].map((paragraph) => {
    const italic = ITALIC_LINE.exec(paragraph);
    assert.notEqual(italic, null, "two paragraphs in italics follow it");
    return italic[1];
  });
  const [english, quenya] = written.map((one) => one.replace(LINK, "$1"));
  const [link] = [...paragraphs[at + 3].matchAll(LINK)];
  assert.notEqual(link, undefined, "a link follows the caption");
  return {
    alt,
    file,
    written,
    english,
    quenya,
    linkWords: link[1],
    linkAddress: link[2],
  };
}

describe("the README's banner", () => {
  it("shows a JPEG picture the repo keeps in assets/images/", () => {
    const { file } = banner();
    assert.match(file, /^\.\/assets\/images\/[\w-]+\.jpeg$/);
    const picture = fs.readFileSync(inRepo(file));
    assert.equal(picture.subarray(0, 3).toString("hex"), "ffd8ff");
  });

  it("has a caption, in English and then in Quenya, that is the picture's alt text, word for word, a link given as its words", () => {
    const { alt, english, quenya } = banner();
    assert.equal(`${english} ${quenya}`, alt);
  });

  it("keeps the caption's references in both languages: the text's place in The History of Middle-earth, and the site, as a link", () => {
    for (const paragraph of banner().written) {
      assert.equal(
        paragraph.includes(
          "The History of Middle-earth, vol. XII, pp. 396–402)",
        ),
        true,
      );
      assert.equal(
        paragraph.includes(
          "([glaemscrafu.jrrvf.com](https://glaemscrafu.jrrvf.com/))",
        ),
        true,
      );
    }
  });

  it("gives the caption of the Quenya worked example: the English its gloss renders, and, after the page file's words that introduce it, the gloss's Quenya", () => {
    const { english, quenya } = banner();
    const caption = readCaption(inRepo(EXAMPLE.glossFile), "quenya");
    const { lead } = readPageWords(inRepo(EXAMPLE.pageFile));
    assert.equal(english, caption.english);
    assert.equal(quenya, `${lead} ${caption.text}`);
  });

  it("is followed by a link, in the words of the page's heading, that opens the repo's site on GitHub Pages", () => {
    const { linkWords, linkAddress } = banner();
    assert.equal(linkWords, readPageWords(inRepo(EXAMPLE.pageFile)).heading);
    assert.equal(linkAddress, PAGES_SITE);
  });
});

describe("the repo's site, built from the Quenya worked example", () => {
  let folder;
  let page;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "readme-banner-site-"));
    buildListeningPage({
      pageFile: inRepo(EXAMPLE.pageFile),
      glossFile: inRepo(EXAMPLE.glossFile),
      readingFile: inRepo(EXAMPLE.readingFile),
      folder: path.join(folder, "site"),
      language: languageOf(readShippedSettings(), "quenya"),
    });
    page = fs.readFileSync(path.join(folder, "site", "index.html"), "utf8");
  });

  after(() => fs.rmSync(folder, { recursive: true, force: true }));

  it("shows the README's caption, its Quenya marked as Quenya, under the link's words, and plays the example's reading", () => {
    const { english, quenya, linkWords } = banner();
    const { lead, audio } = readPageWords(inRepo(EXAMPLE.pageFile));
    const text = quenya.slice(lead.length + 1);
    for (const shown of [
      `<h1>${asHtmlText(linkWords)}</h1>`,
      `<p>${asHtmlText(lead)}</p>`,
      ` lang="qya">${asHtmlText(text)}</p>`,
      `<p>${asHtmlText(english)}</p>`,
      ` src="${audio}"`,
    ])
      assert.equal(page.includes(shown), true, `it has ${shown}`);
    assert.equal(
      fs
        .readFileSync(path.join(folder, "site", audio))
        .equals(fs.readFileSync(inRepo(EXAMPLE.readingFile))),
      true,
    );
  });
});
