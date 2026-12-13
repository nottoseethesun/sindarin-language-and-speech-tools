/**
 * Tests that hold the README's banner to itself: its picture is a file
 * the repo keeps, the caption beneath the picture is the picture's alt
 * text, so that a reader who cannot see the picture is told what one who
 * can is told, and the caption keeps its two references.
 * @module test/readme-banner-caption.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** A Markdown image in a paragraph of its own: its alt text, file and title. */
const IMAGE_LINE = /^!\[(.*)\]\((\S+) "[^"]*"\)$/;

/** A Markdown paragraph in italics: its words. */
const ITALIC_LINE = /^\*(.*)\*$/;

/** A Markdown link: its words, which are what a reader sees of it. */
const LINK = /\[([^\]]+)\]\([^)\s]+\)/g;

/**
 * The README's banner: the picture's alt text and file, and the caption
 * beneath it, as its Markdown writes it.
 *
 * @returns {{alt: string, file: string, caption: string}} The banner
 */
function banner() {
  const paragraphs = fs
    .readFileSync(path.join(REPO_TOP, "README.md"), "utf8")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim());
  const at = paragraphs.findIndex((paragraph) => IMAGE_LINE.test(paragraph));
  assert.notEqual(at, -1, "the README has a picture in a paragraph of its own");
  const [, alt, file] = IMAGE_LINE.exec(paragraphs[at]);
  const caption = ITALIC_LINE.exec(paragraphs[at + 1]);
  assert.notEqual(caption, null, "a paragraph in italics follows the picture");
  return { alt, file, caption: caption[1] };
}

describe("the README's banner", () => {
  it("shows a JPEG picture the repo keeps in assets/images/", () => {
    const { file } = banner();
    assert.match(file, /^\.\/assets\/images\/[\w-]+\.jpeg$/);
    const picture = fs.readFileSync(path.join(REPO_TOP, file));
    assert.equal(picture.subarray(0, 3).toString("hex"), "ffd8ff");
  });

  it("has a caption that is the picture's alt text, word for word, a link given as its words", () => {
    const { alt, caption } = banner();
    assert.equal(caption.replace(LINK, "$1"), alt);
  });

  it("keeps the caption's references: the text's place in The History of Middle-earth, and the site, as a link", () => {
    const { caption } = banner();
    assert.equal(
      caption.includes(
        "The Peoples of Middle-earth (The History of Middle-earth, vol. XII, pp. 396–402)",
      ),
      true,
    );
    assert.equal(
      caption.includes(
        "([glaemscrafu.jrrvf.com](https://glaemscrafu.jrrvf.com/))",
      ),
      true,
    );
  });
});
