/**
 * The system test of the package, on a fresh Ubuntu in a container of
 * LXD: the gate passes in a copy of the repo; the package npm packs
 * installs as the commands of the computer, which read the user's files
 * from the user's home and write nothing in their own folder; and it installs
 * as a dependency of another project, with no git dependency, its
 * commands, the README's example of a text's sounds and the voice's
 * library running there. npm is npm 12.
 * @module test/lxd-package.test
 *
 * LXD runs on Linux alone, for a user it lets run containers. Where it
 * cannot run one, as on macOS, on Windows, and on a Linux without it, the
 * test prints a line that says so and why, and is skipped. Where it runs,
 * it takes what a fresh install takes from outside the computer:
 * Canonical's image of Ubuntu, Node from nodejs.org unless nvm has
 * downloaded it, and the packages from npm's registry. So it is the one
 * test that asks the outside world, and the one test with limits longer
 * than the minute every other test has, which it gives its own hook and
 * tests. In the container's copy of the repo, the gate runs this test
 * too, which finds no LXD there and is skipped.
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  GUEST_USER,
  asUser,
  copyRepo,
  installNode,
  launch,
  lxdNotice,
  lxdUnavailable,
  mustRun,
  newestNode,
  notFromTheRegistry,
  npmMajorOf,
  remove,
  writingFile,
} from "crypto-price-fetchers/lib/lxd-system-test";
import { readmeExamples } from "./helpers/readme-examples.js";

/** How long setting the container up may take: each of launching it, installing Node and copying the repo's files in. */
const SET_UP_LIMIT_MS = 15 * 60_000;

/** How long the gate may take in the container, and `npm ci` before it. */
const GATE_LIMIT_MS = 30 * 60_000;

/** How long an install of the package may take, with the runs of its commands after it. */
const INSTALL_LIMIT_MS = 15 * 60_000;

/** How long deleting the container may take. */
const REMOVE_LIMIT_MS = 2 * 60_000;

/** The container's user's home. */
const HOME = GUEST_USER.home;

/** The copy of the repo in the container. */
const GUEST_REPO = `${HOME}/tolkien-language-and-speech-tools`;

/** The folder of the container that the package's archive is packed into. */
const GUEST_PACKS = `${HOME}/packs`;

/** A third language, as an owner's `config.json` may define one. */
const PRIMITIVE = Object.freeze({
  name: "Primitive Elvish",
  tag: "art-x-elvish",
  kind: "the first speech of J. R. R. Tolkien's Elves",
  stages: [{ code: "p", name: "Primitive Elvish" }],
});

/**
 * The repo's top folder here.
 *
 * @returns {string} Its path
 */
function repoTop() {
  return path.resolve(import.meta.dirname, "..");
}

/**
 * The archive `npm pack` makes of the package, in the container.
 *
 * @returns {string} Its path
 */
function guestArchive() {
  const { name, version } = JSON.parse(
    fs.readFileSync(path.join(repoTop(), "package.json"), "utf8"),
  );
  return `${GUEST_PACKS}/${name}-${version}.tgz`;
}

/**
 * Runs a command in the container as its user, and throws when it fails.
 *
 * @param {string} container - The container
 * @param {string[]} command - The command and its arguments
 * @param {{cwd?: string, limitMs: number}} options - The folder it runs in, the user's home unless named, and how long it may take
 * @returns {Promise<string>} What it printed as its output
 */
function asTheUser(container, command, { cwd = HOME, limitMs }) {
  return mustRun(command.join(" "), "lxc", asUser(container, command, cwd), {
    limitMs,
  });
}

/** Why LXD cannot run a container here, or null when it can. */
const UNAVAILABLE = lxdUnavailable();

if (UNAVAILABLE !== null)
  console.log(lxdNotice("The LXD test of the package", UNAVAILABLE));

describe(
  "the package, on a fresh Ubuntu in a container of LXD",
  {
    skip: UNAVAILABLE ?? false,
  },
  () => {
    const container = `tolkien-package-test-${process.pid}`;

    before(
      async () => {
        const limitMs = SET_UP_LIMIT_MS;
        await launch(container, limitMs);
        const version = await newestNode(process.versions.node.split(".")[0]);
        await installNode(container, {
          version,
          npmMajor: npmMajorOf(repoTop()),
          limitMs,
        });
        await copyRepo(container, {
          repoTop: repoTop(),
          guestFolder: GUEST_REPO,
          limitMs,
        });
        await asTheUser(container, ["mkdir", "-p", GUEST_PACKS], { limitMs });
        const pack = [
          "npm",
          "pack",
          "--ignore-scripts",
          "--pack-destination",
          GUEST_PACKS,
        ];
        await asTheUser(container, pack, { cwd: GUEST_REPO, limitMs });
        await asTheUser(
          container,
          writingFile(`${HOME}/ithil.txt`, "Ithil\n"),
          {
            limitMs,
          },
        );
      },
      { timeout: 4 * SET_UP_LIMIT_MS },
    );

    after(() => remove(container), { timeout: REMOVE_LIMIT_MS });

    it(
      "passes the gate, npm run check, in a copy of the repo, after npm ci",
      { timeout: GATE_LIMIT_MS },
      async () => {
        const options = { cwd: GUEST_REPO, limitMs: GATE_LIMIT_MS };
        await asTheUser(container, ["npm", "ci"], options);
        await asTheUser(container, ["npm", "run", "check"], options);
      },
    );

    it(
      "installs from the archive npm packs as the commands of the computer, which read the user's files from the user's home and write nothing in their own folder",
      { timeout: INSTALL_LIMIT_MS },
      async () => {
        const options = { limitMs: INSTALL_LIMIT_MS };
        const user = (command) => asTheUser(container, command, options);
        await user(["npm", "install", "--global", guestArchive()]);
        const installed = `${HOME}/.npm-global/lib/node_modules/tolkien-language-and-speech-tools`;
        const listing = ["find", installed, "-printf", "%P %s %T@\\n"];
        const before = await user(listing);
        assert.equal(
          await user(["text-sounds", `${HOME}/ithil.txt`]),
          "ˈi.θil\n",
        );
        const settings = `${HOME}/.config/tolkien-language-and-speech-tools/config.json`;
        await user(
          writingFile(
            settings,
            JSON.stringify({ languages: { primitive: PRIMITIVE } }),
          ),
        );
        assert.match(
          await user(["eldamo-lookup", "--help"]),
          /\n {2}primitive {2}Primitive Elvish: p Primitive Elvish\n/,
        );
        const sample = `${GUEST_REPO}/test/fixtures/eldamo-sample.xml`;
        const moon = await user([
          "eldamo-lookup",
          "--data-file",
          sample,
          "gloss",
          "moon",
        ]);
        assert.match(moon, /Ithil {2}\[n\] "Moon"/);
        const fetchHelp = await user(["fetch-outside-sources", "--help"]);
        assert.equal(
          fetchHelp.includes(
            `${HOME}/.local/share/tolkien-language-and-speech-tools/outside-sources`,
          ),
          true,
        );
        const example = `${GUEST_REPO}/assets/sindarin/caption`;
        await user([
          "listening-page",
          "--page",
          `${example}.page.json`,
          "--gloss",
          `${example}.gloss.json`,
          "--reading",
          `${example}.reading.mp3`,
          "--out",
          `${HOME}/page`,
        ]);
        await user(["test", "-s", `${HOME}/page/index.html`]);
        assert.equal(await user(listing), before);
      },
    );

    it(
      "installs as a dependency of another project, from the archive and npm's registry alone, and its commands, the README's example of a text's sounds, which imports its modules by the package's name, and the voice's library run there",
      { timeout: INSTALL_LIMIT_MS },
      async () => {
        const project = `${HOME}/project`;
        const options = { cwd: project, limitMs: INSTALL_LIMIT_MS };
        const user = (command) => asTheUser(container, command, options);
        await asTheUser(container, ["mkdir", "-p", project], options);
        await user(["npm", "init", "-y"]);
        await user(["npm", "install", guestArchive()]);
        const lock = JSON.parse(await user(["cat", "package-lock.json"]));
        assert.deepEqual(
          notFromTheRegistry(lock).filter(
            (entry) =>
              !entry.startsWith("tolkien-language-and-speech-tools from file:"),
          ),
          [],
        );
        const sounds = await user([
          "npx",
          "--no",
          "--",
          "text-sounds",
          `${HOME}/ithil.txt`,
        ]);
        assert.equal(sounds, "ˈi.θil\n");
        const example = await user([
          "node",
          "--input-type=module",
          "--eval",
          readmeExamples().get("Write a Text's Sounds"),
        ]);
        assert.equal(example, "ˈi.θil\n");
        const voice = await user([
          "node",
          "--input-type=module",
          "--eval",
          'await import("onnxruntime-node"); console.log("loaded");',
        ]);
        assert.equal(voice, "loaded\n");
      },
    );
  },
);
