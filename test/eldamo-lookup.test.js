/**
 * Tests of the lookup in Eldamo's data file: the reading of the xml and
 * the matching of `lib/eldamo-lookup.js`, and its command line,
 * `bin/end-user/eldamo-lookup.js`, run as its user runs it, against a
 * sample in the form of Eldamo's file, `test/fixtures/eldamo-sample.xml`,
 * written for these tests and named with `--data-file`. The repo keeps no
 * copy of Eldamo's own file, and no test reads the copy
 * `npm run fetch-outside-sources` fetches. The command line reads an
 * owner's `config.json` of the test's own (`test/helpers/own-settings.js`),
 * never the owner's.
 * @module test/eldamo-lookup.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  entriesOf,
  entriesWith,
  glossMatches,
  grammarArticles,
  lineOf,
  markCounts,
  readEntries,
  wordMatches,
} from "../lib/eldamo-lookup.js";
import { ownSettingsEnv } from "./helpers/own-settings.js";

/** The repo's top folder. */
const REPO_TOP = fileURLToPath(new URL("..", import.meta.url));

/** The sample data file, from the repo's top. */
const SAMPLE = "test/fixtures/eldamo-sample.xml";

/** Eldamo's codes of Sindarin's stages, in the order the settings give them. */
const SINDARIN_STAGES = Object.freeze(["s", "n", "ns"]);

/** A third language, as an owner's `config.json` may define one. */
const PRIMITIVE = Object.freeze({
  name: "Primitive Elvish",
  tag: "art-x-elvish",
  kind: "the first speech of J. R. R. Tolkien's Elves",
  stages: [{ code: "p", name: "Primitive Elvish" }],
});

/**
 * The sample's entries for Sindarin's stages.
 *
 * @returns {object[]} The entries
 */
function sample() {
  return readEntries(path.join(REPO_TOP, SAMPLE), SINDARIN_STAGES);
}

/**
 * The sample's entry of a word at a stage.
 *
 * @param {string} stage - The stage's code
 * @param {string} word - The word
 * @returns {object} The entry
 */
function entry(stage, word) {
  return sample().find((one) => one.stage === stage && one.word === word);
}

/**
 * Runs the command line on the sample, from the repo's top folder.
 *
 * @param {string[]} args - The command and what follows it
 * @param {string} [dataFile] - The data file, the sample unless another is named
 * @param {object|string} [own] - What the owner's `config.json` holds: no settings, unless a test gives some
 * @returns {{status: number, stdout: string, stderr: string}} How it ended and what it printed
 */
function run(args, dataFile = SAMPLE, own = {}) {
  return spawnSync(
    process.execPath,
    ["bin/end-user/eldamo-lookup.js", "--data-file", dataFile, ...args],
    {
      cwd: REPO_TOP,
      encoding: "utf8",
      env: { ...process.env, ...ownSettingsEnv(own) },
    },
  );
}

describe("the entries of Eldamo's data", () => {
  it("are those of the stages asked for alone, in the file's order: for another language's stages, its words, a word within another among them", () => {
    const words = (stages) =>
      readEntries(path.join(REPO_TOP, SAMPLE), stages).map(
        (one) => `${one.stage}.${one.word}.${one.rank}`,
      );
    assert.deepEqual(words(["q"]), ["q.isil.0"]);
    assert.deepEqual(words(["q", "p"]), ["p.talam.1", "q.isil.0"]);
    assert.deepEqual(words(["x"]), []);
  });

  it("are those of Sindarin, Noldorin and neo-Sindarin, a word within another and one of another language left out", () => {
    const words = sample().map((one) => `${one.stage}.${one.word}`);
    assert.deepEqual(words, [
      "s.basic grammar",
      "s.soft mutation",
      "s.Ithil",
      "s.talan",
      "n.talan",
      "s.dôr",
      "n.thia-",
      "ns.nev-",
      "s.na¹",
      "s.Imladris",
      "s.ithildin",
    ]);
  });

  it("hold each word's sources, the forms its sources attest, and its notes without their markup", () => {
    const talan = entry("s", "talan");
    assert.deepEqual(talan.sources, ["LotR/0342.4112", "NM/362.1611"]);
    assert.deepEqual(talan.attestedForms, ["plural=telain"]);
    assert.equal(talan.notes, "A platform in a tree.");
    assert.equal(
      entry("s", "Ithil").notes,
      'The usual name of the Moon; "a &gt; b" stays as written.',
    );
  });

  it("hold the word Eldamo recommends instead, the one a word is combined into, its mark and its older start", () => {
    assert.deepEqual(entry("n", "thia-").useInstead, ["ns.nev-"]);
    assert.deepEqual(entry("n", "talan").combinedInto, ["s.talan"]);
    assert.equal(entry("ns", "nev-").mark, "!");
    assert.equal(entry("s", "dôr").oldStart, "nd-");
    assert.equal(
      entry("s", "Imladris").gloss,
      'Rivendell, "Deep Dale of the Cleft"',
    );
  });

  it("are refused when the xml has a tag or a comment that never ends", () => {
    assert.throws(() => entriesOf('<word l="s" v="x"', ["s"]), /never ends/);
    assert.throws(() => entriesOf("<a><!-- no end</a>", ["s"]), /never ends/);
  });
});

describe("a lookup", () => {
  it("finds a gloss by a whole word of it, in any letter case, and by part of a word only when asked", () => {
    const ithil = entry("s", "Ithil");
    const ithildin = entry("s", "ithildin");
    assert.equal(glossMatches(ithil, "moon", false), true);
    assert.equal(glossMatches(ithildin, "moon", false), false);
    assert.equal(glossMatches(ithildin, "moon", true), true);
    assert.equal(glossMatches(entry("s", "na¹"), "to", false), true);
    assert.equal(glossMatches(ithildin, "shows by moonlight", false), true);
  });

  it("finds an Elvish form whole, with or without its number or a stem's hyphen, and in part only when asked", () => {
    assert.equal(wordMatches(entry("s", "na¹"), "na", false), true);
    assert.equal(wordMatches(entry("n", "thia-"), "Thia", false), true);
    assert.equal(wordMatches(entry("s", "ithildin"), "ithil", false), false);
    assert.equal(wordMatches(entry("s", "ithildin"), "ithil", true), true);
  });

  it("lists the stages in the order they were asked for in, whatever the file's order", () => {
    const entries = readEntries(path.join(REPO_TOP, SAMPLE), ["n", "s"]);
    assert.deepEqual(
      entriesWith(entries, wordMatches, "talan").map((one) => one.stage),
      ["n", "s"],
    );
    assert.deepEqual(grammarArticles(entries), []);
  });

  it("lists Sindarin first, and leaves out names and grammar articles unless names are asked for", () => {
    const found = (term, how) =>
      entriesWith(sample(), wordMatches, term, how).map(
        (one) => `${one.stage}.${one.word}`,
      );
    assert.deepEqual(found("talan"), ["s.talan", "n.talan"]);
    assert.deepEqual(found("imladris"), []);
    assert.deepEqual(found("imladris", { names: true }), ["s.Imladris"]);
    assert.deepEqual(found("soft mutation", { names: true }), []);
    assert.deepEqual(found("ithil", { part: true }), ["s.Ithil", "s.ithildin"]);
  });

  it("writes an entry on a line, with its mark, its older start, what Eldamo says to use and the attested forms", () => {
    assert.equal(lineOf(entry("s", "dôr")), ' s    dôr [nd-]  [n] "land"');
    assert.equal(
      lineOf(entry("n", "thia-")),
      ' n    thia-  [vb] "to appear, seem"  ⚠ use ns.nev-  | attested: present=thia',
    );
    assert.equal(
      lineOf(entry("ns", "nev-")),
      'ns !  nev-  [vb] "to seem, appear"',
    );
    assert.equal(
      lineOf(entry("s", "ithildin")),
      ' s    ithildin  [n] "moon-star" (neo: "an alloy that shows by moonlight")',
    );
    assert.equal(
      lineOf(entry("n", "talan")),
      ' n    talan  [n] "flet"  → s.talan',
    );
  });

  it("gives the Sindarin grammar articles by title, and the count of entries under each mark", () => {
    assert.deepEqual(grammarArticles(sample()), [
      {
        title: "basic grammar",
        text: "The first rule: an adjective follows its noun.",
      },
      { title: "soft mutation", text: "After i, the, t becomes d." },
    ]);
    assert.deepEqual(markCounts(sample()), [
      { stage: "n", mark: "", count: 2 },
      { stage: "ns", mark: "!", count: 1 },
      { stage: "s", mark: "", count: 8 },
    ]);
  });
});

describe("the lookup's command line", () => {
  it("lists the words of each term, with sources and notes when asked, and ends with exit code 0", () => {
    const listed = run(["gloss", "moon", "flet"]);
    assert.equal(listed.stderr, "");
    assert.equal(listed.status, 0);
    assert.equal(
      listed.stdout,
      [
        "=== moon",
        ' s    Ithil  [n] "Moon"',
        "=== flet",
        ' s    talan  [n] "platform, flet"  | attested: plural=telain',
        ' n    talan  [n] "flet"  → s.talan',
        "",
      ].join("\n"),
    );
    const noted = run(["word", "talan", "--notes"]).stdout;
    assert.match(noted, / {6}sources: LotR\/0342\.4112; NM\/362\.1611\n/);
    assert.match(noted, / {6}notes: A platform in a tree\.\n/);
  });

  it("prints the grammar articles' titles or one article, and the counts under each mark", () => {
    assert.equal(
      run(["grammar"]).stdout,
      "basic grammar  (46 characters)\nsoft mutation  (26 characters)\n",
    );
    assert.equal(
      run(["grammar", "Soft Mutation"]).stdout,
      "After i, the, t becomes d.\n",
    );
    assert.equal(
      run(["marks"]).stdout,
      " n  (none) 2\nns  !      1\n s  (none) 8\n",
    );
  });

  it("looks words up in the language --language names, of those the settings define, an owner's among them, and refuses one they do not define", () => {
    const quenya = run(["--language", "quenya", "gloss", "moon"]);
    assert.equal(quenya.stderr, "");
    assert.equal(quenya.stdout, '=== moon\n q    isil  [n] "Moon"\n');
    assert.equal(
      run(["gloss", "moon"]).stdout,
      '=== moon\n s    Ithil  [n] "Moon"\n',
    );
    const own = { languages: { primitive: PRIMITIVE } };
    const floor = '=== floor\n p    talam  [n] "floor"\n';
    assert.equal(
      run(["--language", "primitive", "gloss", "floor"], SAMPLE, own).stdout,
      floor,
    );
    assert.equal(
      run(["gloss", "floor"], SAMPLE, { ...own, language: "primitive" }).stdout,
      floor,
    );
    const none = run(["--language", "primitive", "gloss", "floor"]);
    assert.equal(none.status, 1);
    assert.equal(none.stdout, "");
    assert.match(
      none.stderr,
      /option '--language <language>' argument 'primitive' is invalid\. Allowed choices are sindarin, quenya\./,
    );
  });

  it("lists the languages the settings define in its help, and stops on a config.json that its check refuses, though it still answers --help", () => {
    const help = run(["--help"], SAMPLE, {
      languages: { primitive: PRIMITIVE },
    });
    assert.equal(help.status, 0);
    assert.match(
      help.stdout,
      /\n {2}sindarin {2}Sindarin: s Sindarin, n Noldorin, ns neo-Sindarin\n {2}quenya {2}Quenya: q Quenya, mq Middle Quenya, nq neo-Quenya\n {2}primitive {2}Primitive Elvish: p Primitive Elvish\n/,
    );
    assert.match(
      help.stdout,
      /\(choices:\s+"sindarin",\s+"quenya",\s+"primitive",\s+default:\s+"sindarin"\)/,
    );
    const refused = run(["marks"], SAMPLE, { colour: "blue" });
    assert.equal(refused.status, 1);
    assert.equal(refused.stdout, "");
    assert.equal(
      refused.stderr,
      "Error: config.json → colour is not a setting this tool reads\n",
    );
    const helped = run(["--help"], SAMPLE, { colour: "blue" });
    assert.equal(helped.status, 0);
    assert.match(helped.stdout, /^Usage: eldamo-lookup /);
  });

  it("ends with exit code 1 when nothing is found, for terms that do not fit the command, and for a data file that is not there, naming the command that fetches it", () => {
    const none = run(["word", "zzz"]);
    assert.equal(none.status, 1);
    assert.equal(none.stdout, "=== zzz\n   (none)\n");
    assert.equal(run(["grammar", "no such article"]).status, 1);
    const bare = run(["gloss"]);
    assert.equal(bare.status, 1);
    assert.match(bare.stderr, /gloss takes at least one term/);
    assert.equal(run(["marks", "extra"]).status, 1);
    const missing = run(["marks"], "test/fixtures/none.xml");
    assert.equal(missing.status, 1);
    assert.equal(
      missing.stderr,
      "Error: There is no file test/fixtures/none.xml: fetch-outside-sources, or npm run fetch-outside-sources in a clone of the repo, fetches the copy this repo pins, and --data-file names another.\n",
    );
  });
});
