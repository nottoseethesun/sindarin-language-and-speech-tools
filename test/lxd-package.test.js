/**
 * The system test of the package, on a fresh Ubuntu in a container of
 * LXD: the gate passes in a copy of the repo; the package npm packs
 * installs as the commands of the computer by the README's step 2,
 * `tlst-install` installing the rest, and its commands read the user's
 * files from the user's home, write nothing in their own folder, look
 * "friend" up in the lexicon, as step 3 does, speak mellon and play it,
 * as step 4 does, on the dummy sound device of SDL, the library ffplay
 * plays through, since the container has no sound device, and speak a
 * text; and it
 * installs as a dependency of another project, with no git dependency,
 * its commands, the README's example of a text's sounds and the voice's
 * library running there. npm is npm 12.
 * @module test/lxd-package.test
 *
 * LXD runs on Linux alone, for a user it lets run containers. Where it
 * cannot run one, as on macOS, on Windows, and on a Linux without it, the
 * test prints a line that says so and why, and is skipped. Where it runs,
 * it takes from outside the computer what a fresh install and the gate
 * take: Canonical's image of Ubuntu, Node from nodejs.org unless nvm has
 * downloaded it, the packages from npm's registry, the outside sources
 * from GitHub and Hugging Face, packages from Ubuntu's archive, espeak-ng
 * and ffmpeg among them, and the releases of actionlint and zizmor from
 * GitHub. So it is the one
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
  asRoot,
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
import { EVERY_PART_THERE, FIRST_TRY } from "../lib/install.js";
import { FRIEND_SPOKEN } from "../lib/spoken-reading.js";
import { readmeExamples } from "./helpers/readme-examples.js";

/** How long setting the container up may take: each of launching it, installing Node and copying the repo's files in. */
const SET_UP_LIMIT_MS = 15 * 60_000;

/** How long the gate may take in the container, and `npm ci` before it. */
const GATE_LIMIT_MS = 30 * 60_000;

/** How long an install of the package may take, with the runs of its commands after it. */
const INSTALL_LIMIT_MS = 15 * 60_000;

/** How long `tlst-install` may take, which fetches the outside sources, 171 megabytes, and installs espeak-ng and ffmpeg with apt. */
const REST_LIMIT_MS = 30 * 60_000;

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
 * @param {{cwd?: string, limitMs: number, input?: Buffer}} options - The folder it runs in, the user's home unless named, how long it may take, and what it reads, nothing unless given
 * @returns {Promise<string>} What it printed as its output
 */
function asTheUser(container, command, { cwd = HOME, limitMs, input }) {
  return mustRun(command.join(" "), "lxc", asUser(container, command, cwd), {
    limitMs,
    input,
  });
}

/**
 * Sets apt and debconf in the container to answer as the user who runs
 * `tlst-install` does, since no one is there to answer them: apt takes
 * yes for its question whether to install, and debconf takes each
 * package's default for its questions.
 *
 * @param {string} container - The container
 * @param {number} limitMs - How long each step may take
 * @returns {Promise<void>}
 */
async function answerAsTheUser(container, limitMs) {
  const assumeYes = writingFile(
    "/etc/apt/apt.conf.d/90assume-yes",
    'APT::Get::Assume-Yes "true";\n',
  );
  await mustRun(
    "Setting apt to take yes",
    "lxc",
    asRoot(container, assumeYes),
    {
      limitMs,
    },
  );
  await mustRun(
    "Setting debconf to take the defaults",
    "lxc",
    asRoot(container, ["debconf-set-selections"]),
    {
      limitMs,
      input: Buffer.from("debconf debconf/frontend select Noninteractive\n"),
    },
  );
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
        await answerAsTheUser(container, limitMs);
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
      "installs from the archive npm packs as the commands of the computer, by the README's step 2, and its commands read the user's files from the user's home, write nothing in their own folder, and, once tlst-install has installed the rest, look friend up in the lexicon, as step 3 does, speak mellon and play it, as step 4 does, on a dummy sound device, and speak a text",
      { timeout: INSTALL_LIMIT_MS + REST_LIMIT_MS },
      async () => {
        const options = { limitMs: INSTALL_LIMIT_MS };
        const user = (command) => asTheUser(container, command, options);
        await user([
          "npm",
          "install",
          "--global",
          "--ignore-scripts",
          guestArchive(),
        ]);
        const installed = `${HOME}/.npm-global/lib/node_modules/tolkien-language-and-speech-tools`;
        const listing = ["find", installed, "-printf", "%P %s %T@\\n"];
        const before = await user(listing);
        assert.equal(
          await user(["tlst-text-sounds", `${HOME}/ithil.txt`]),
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
          await user(["tlst-eldamo-lookup", "--help"]),
          /\n {2}primitive {2}Primitive Elvish: p Primitive Elvish\n/,
        );
        const sample = `${GUEST_REPO}/test/fixtures/eldamo-sample.xml`;
        const moon = await user([
          "tlst-eldamo-lookup",
          "--data-file",
          sample,
          "gloss",
          "moon",
        ]);
        assert.match(moon, /Ithil {2}\[n\] "Moon"/);
        const installHelp = await user(["tlst-install", "--help"]);
        assert.match(
          installHelp.replace(/\n +/g, " "),
          /installed with sudo apt update, then sudo apt install espeak-ng ffmpeg;/,
        );
        assert.equal(
          installHelp.includes(
            `${HOME}/.local/share/tolkien-language-and-speech-tools/outside-sources,`,
          ),
          true,
        );
        const example = `${GUEST_REPO}/assets/sindarin/caption`;
        await user([
          "tlst-listening-page",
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
        const rest = await asTheUser(container, ["tlst-install"], {
          limitMs: REST_LIMIT_MS,
          input: Buffer.from("y\ny\n"),
        });
        assert.equal(rest.includes(`\n${EVERY_PART_THERE}\n`), true);
        assert.equal(rest.trimEnd().split("\n").at(-1), `  ${FIRST_TRY}`);
        assert.match(
          await user(FIRST_TRY.split(" ")),
          /\n s {4}mellon {2}\[n\] "friend"/,
        );
        assert.match(
          await user([
            "env",
            "SDL_AUDIODRIVER=dummy",
            ...FRIEND_SPOKEN.split(" "),
          ]),
          /^The reading: \d+\.\d seconds, played\n$/,
        );
        await user([
          "tlst-spoken-reading",
          "--figures",
          `${example}.reading.json`,
          "--gloss",
          `${example}.gloss.json`,
          "--exceptions",
          `${example}.names.json`,
          "--out",
          `${HOME}/reading.mp3`,
        ]);
        await user(["test", "-s", `${HOME}/reading.mp3`]);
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
        await user(["npm", "install", "--ignore-scripts", guestArchive()]);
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
          "tlst-text-sounds",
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
