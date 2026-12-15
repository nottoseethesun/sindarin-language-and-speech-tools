/**
 * Tests of `lib/http-url.js`, which says whether a text is an http or
 * https url.
 * @module test/http-url.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isHttpUrl } from "../lib/http-url.js";

describe("isHttpUrl", () => {
  it("takes an http or https url, with a port, a path or a query", () => {
    for (const url of [
      "https://github.com/nottoseethesun/tolkien-language-and-speech-tools",
      "http://127.0.0.1:8080",
      "https://huggingface.co/rhasspy/piper-voices?download=true",
    ])
      assert.equal(isHttpUrl(url), true, url);
  });

  it("refuses a url of another scheme, text that is no url, and what is no text", () => {
    for (const url of [
      "ftp://example.com",
      "file:///etc/passwd",
      "notaurl",
      "github.com/nottoseethesun",
      "",
      undefined,
      null,
    ])
      assert.equal(isHttpUrl(url), false, String(url));
  });
});
