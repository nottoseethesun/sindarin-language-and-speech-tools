/**
 * Tests of `lib/home-folders.js`: the folders in the user's home that
 * hold the user's settings and the outside sources, as the XDG Base
 * Directory Specification sets them out. Each test hands the functions an
 * environment and a home folder of its own, so none reads the computer's.
 * @module test/home-folders.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  TOOLS_FOLDER,
  dataFolder,
  settingsFolder,
} from "../lib/home-folders.js";

/** A home folder of the tests' own, which no test writes in. */
const HOME = "/home/someone";

describe("the folders in the user's home", () => {
  it("hold a folder of the repo's name", () => {
    assert.equal(TOOLS_FOLDER, "tolkien-language-and-speech-tools");
  });

  it("are ~/.config and ~/.local/share when the XDG variables are unset", () => {
    assert.equal(
      settingsFolder({}, HOME),
      "/home/someone/.config/tolkien-language-and-speech-tools",
    );
    assert.equal(
      dataFolder({}, HOME),
      "/home/someone/.local/share/tolkien-language-and-speech-tools",
    );
  });

  it("are the folders the XDG variables name, when each is an absolute path", () => {
    const environment = {
      XDG_CONFIG_HOME: "/settings",
      XDG_DATA_HOME: "/data",
    };
    assert.equal(
      settingsFolder(environment, HOME),
      "/settings/tolkien-language-and-speech-tools",
    );
    assert.equal(
      dataFolder(environment, HOME),
      "/data/tolkien-language-and-speech-tools",
    );
  });

  it("pass over a variable that is empty or no absolute path, as the specification says", () => {
    for (const value of ["", "relative/folder"]) {
      const environment = { XDG_CONFIG_HOME: value, XDG_DATA_HOME: value };
      assert.equal(
        settingsFolder(environment, HOME),
        "/home/someone/.config/tolkien-language-and-speech-tools",
      );
      assert.equal(
        dataFolder(environment, HOME),
        "/home/someone/.local/share/tolkien-language-and-speech-tools",
      );
    }
  });
});
