/**
 * Tests of Sindarin's rules of spelling and sound,
 * `lib/sindarin-sounds.js`, which give a Sindarin text its sounds, held to
 * the rules of `docs/language/pronouncing.md` and to the IPA file the repo keeps
 * for the worked example, the caption of a README banner; and of the
 * sounds tool's command line, `bin/end-user/tlst-text-sounds.js`, run as its
 * user runs it, in Sindarin and in the language `--language` names, with
 * an owner's `config.json` of the test's own
 * (`test/helpers/own-settings.js`).
 * @module test/sindarin-sounds.test
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  soundsOfText,
  soundsOfWord,
  textAsEspeakCodes,
  textAsIpa,
} from "../lib/sindarin-sounds.js";
import { NoRuleError } from "../lib/spelling-sounds.js";
import { ownSettingsEnv } from "./helpers/own-settings.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The names of the banner's caption that are spelt by English rules. */
const NAMES_FILE = "assets/sindarin/caption.names.json";

/**
 * A word's IPA.
 *
 * @param {string} word - The word
 * @returns {string} Its IPA
 */
function ipa(word) {
  return soundsOfWord(word).ipa;
}

/**
 * A word's codes for espeak-ng's Welsh voice.
 *
 * @param {string} word - The word
 * @returns {string} Its codes
 */
function codes(word) {
  return soundsOfWord(word).espeak;
}

/**
 * A file of `assets/sindarin/`, as text.
 *
 * @param {string} name - The file's name
 * @returns {string} What the file holds
 */
function sindarinFile(name) {
  return fs.readFileSync(
    path.join(REPO_TOP, "assets", "sindarin", name),
    "utf8",
  );
}

/**
 * Runs the command line from the repo's top folder.
 *
 * @param {string[]} args - Its arguments
 * @param {object} [own] - What the owner's `config.json` holds: no settings, unless a test gives some
 * @returns {{status: number, stdout: string, stderr: string}} How it ended and what it printed
 */
function run(args, own = {}) {
  return spawnSync(
    process.execPath,
    ["bin/end-user/tlst-text-sounds.js", ...args],
    {
      cwd: REPO_TOP,
      encoding: "utf8",
      env: { ...process.env, ...ownSettingsEnv(own) },
    },
  );
}

describe("a Sindarin word's sounds", () => {
  it("give c, g, th, dh and ch one sound each, and f the sound of v at a word's end", () => {
    assert.equal(ipa("calad"), "ˈka.lad");
    assert.equal(ipa("galadh"), "ˈɡa.lað");
    assert.equal(ipa("Ithil"), "ˈi.θil");
    assert.equal(ipa("chem"), "ˈxɛm");
    assert.equal(ipa("Nindalf"), "ˈnin.dalv");
  });

  it("stress a longer word on the second syllable from the end when it is heavy, and on the third when it is light", () => {
    assert.equal(ipa("edhellen"), "ɛˈðɛl.lɛn");
    assert.equal(ipa("Imladris"), "imˈla.dris");
    assert.equal(ipa("hiriol"), "ˈhi.riˌɔl");
    assert.equal(ipa("Berian"), "ˈbɛ.riˌan");
    assert.equal(soundsOfWord("edhellen").stress, 2);
    assert.equal(soundsOfWord("hiriol").stress, 1);
  });

  it("count th as one consonant, and ph or a single m between vowels as two", () => {
    assert.equal(ipa("linnathon"), "ˈlin.naˌθɔn");
    assert.equal(ipa("Orophin"), "ɔˈrɔf.fin");
    assert.equal(ipa("Turamarth"), "tuˈra.marθ");
  });

  it("make one syllable of a diphthong, eu among them, and two of any other pair of vowels", () => {
    assert.equal(ipa("laer"), "ˈlaɛ̯r");
    assert.equal(soundsOfWord("laer").syllables, 1);
    assert.equal(ipa("leutha"), "ˈlɛu̯.θa");
    assert.equal(ipa("siria"), "ˈsi.riˌa");
    assert.equal(soundsOfWord("siria").syllables, 3);
  });

  it("leave a short word that leans on the next without stress, and pass over the apostrophe of a lost g", () => {
    assert.equal(ipa("i"), "i");
    assert.equal(ipa("bo"), "bɔ");
    assert.equal(soundsOfWord("nan").stress, null);
    assert.equal(ipa("'aladh"), "ˈa.lað");
    assert.equal(ipa("’ondren"), "ˈɔn.drɛn");
  });

  it("are written in the codes of espeak-ng's Welsh voice, a long sound with a colon and two vowels of two syllables with a bar between them", () => {
    assert.equal(codes("hiriol"), "h'iri|,Ol");
    assert.equal(codes("edhellen"), "ED'El:En");
    assert.equal(codes("laer"), "l'AYr");
    assert.equal(codes("thîw"), "T'i:w");
    assert.equal(codes("nguruthos"), "N'uruT,Os");
  });

  it("are those the exceptions list for a word spelt by another language's rules", () => {
    const names = { tolkien: { ipa: "ˈtɔlkiːn", espeak: "t'Olki:n" } };
    assert.deepEqual(soundsOfWord("Tolkien", names), {
      word: "Tolkien",
      ipa: "ˈtɔlkiːn",
      espeak: "t'Olki:n",
      syllables: null,
      stress: null,
      exception: true,
    });
    assert.equal(ipa("Tolkien"), "ˈtɔl.kiˌɛn");
  });

  it("are refused for a word with a letter the rules do not cover, which the error names", () => {
    assert.throws(() => soundsOfWord("quiz"), NoRuleError);
    assert.throws(() => soundsOfWord("quiz"), /the letter "q" in "quiz"/);
  });
});

describe("a Sindarin text's sounds", () => {
  it("keep the text's punctuation around each word, in IPA and in codes", () => {
    const text = "Sí Ithil pant, ar i chirth.";
    assert.equal(textAsIpa(text), "ˈsiː ˈi.θil ˈpant, ar i ˈxirθ.");
    assert.equal(
      textAsEspeakCodes(text),
      "[[s'i:]] [['iTil]] [[p'ant]], [[ar]] [[i]] [[x'irT]].",
    );
    assert.deepEqual(
      soundsOfText(text).map(({ word }) => word),
      ["Sí", "Ithil", "pant", "ar", "i", "chirth"],
    );
  });

  it("are, for the banner caption's sentences, the IPA file the repo keeps", () => {
    const sentences = JSON.parse(sindarinFile("caption.gloss.json")).sentences;
    const names = JSON.parse(sindarinFile("caption.names.json"));
    assert.equal(
      `${textAsIpa(sentences.map(({ sindarin }) => sindarin).join("\n"), names)}\n`,
      sindarinFile("caption.ipa.txt"),
    );
  });
});

describe("the sounds tool's command line", () => {
  let folder;
  let textFile;

  before(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "sindarin-sounds-"));
    textFile = path.join(folder, "text.txt");
    fs.writeFileSync(textFile, "Elrond ortha deithad Thrór. Tolkien\n");
  });

  after(() => fs.rmSync(folder, { recursive: true }));

  it("prints a text in IPA, in espeak-ng's codes with the names a file lists said as it gives them, and as JSON", () => {
    const plain = run([textFile]);
    assert.equal(plain.stderr, "");
    assert.equal(plain.status, 0);
    assert.equal(plain.stdout, "ˈɛl.rɔnd ˈɔr.θa ˈdɛi̯.θad ˈθrɔːr. ˈtɔl.kiˌɛn\n");
    const spoken = run([
      textFile,
      "--format",
      "espeak",
      "--exceptions",
      NAMES_FILE,
    ]);
    assert.equal(
      spoken.stdout,
      "[['ElrOnd]] [['OrTa]] [[d'EjTad]] [[Tr'O:r]]. [[t'Olki:n]]\n",
    );
    const words = JSON.parse(run([textFile, "--format", "json"]).stdout);
    assert.equal(words.length, 5);
    assert.deepEqual(words[1], {
      word: "ortha",
      ipa: "ˈɔr.θa",
      espeak: "'OrTa",
      syllables: 2,
      stress: 1,
      exception: false,
    });
  });

  it("ends with exit code 1, saying why, for a file it cannot read, a form it does not have, and a word the rules do not cover", () => {
    const missing = run([path.join(folder, "none.txt")]);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /^Error: .*none\.txt/);
    const form = run([textFile, "--format", "sounds"]);
    assert.equal(form.status, 1);
    assert.match(form.stderr, /option '--format <form>'.*ipa, espeak and json/);
    const odd = path.join(folder, "odd.txt");
    fs.writeFileSync(odd, "Elrond quiz\n");
    const refused = run([odd]);
    assert.equal(refused.status, 1);
    assert.equal(refused.stdout, "");
    assert.match(
      refused.stderr,
      /^Error: no rule for the letter "q" in "quiz"/,
    );
  });

  it("prints a text by the rules of the language --language names, and refuses a language the settings do not define and one with no rules of sounds", () => {
    const quenya = path.join(folder, "quenya.txt");
    fs.writeFileSync(quenya, "Elen síla lúmenna.\n");
    const printed = run([quenya, "--language", "quenya"]);
    assert.equal(printed.stderr, "");
    assert.equal(printed.stdout, "ˈɛ.lɛn ˈsiː.la luːˈmɛn.na.\n");
    assert.equal(
      run([quenya, "--language", "quenya", "--format", "espeak"]).stdout,
      "[['elen]] [[s'i:la]] [[lu:m'enna]].\n",
    );
    const none = run([quenya, "--language", "telerin"]);
    assert.equal(none.status, 1);
    assert.match(
      none.stderr,
      /argument 'telerin' is invalid\. Allowed choices are sindarin, quenya\./,
    );
    const telerin = {
      name: "Telerin",
      tag: "art-x-telerin",
      kind: "an Elvish language of J. R. R. Tolkien's",
      stages: [{ code: "t", name: "Telerin" }],
    };
    const ruleless = run([quenya, "--language", "telerin"], {
      languages: { telerin },
    });
    assert.equal(ruleless.status, 1);
    assert.equal(
      ruleless.stderr,
      "Error: No rules of sounds are written for Telerin: they are written for sindarin and quenya\n",
    );
  });
});
