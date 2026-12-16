/**
 * Installs what the tools need beside the package, asking before each
 * part: the command line of `tlst-install`.
 * @module lib/install
 *
 * What: after npm installs the package, two parts are left, each needed
 * only by the tools named with it: Eldamo's lexicon and the voices, the
 * outside sources that `tlst-eldamo-lookup` and `tlst-spoken-reading`
 * read; and espeak-ng and ffmpeg, with ffmpeg's rubberband filter, which
 * `tlst-spoken-reading` runs. `runInstall` looks at each part, and asks,
 * y or n, before it installs one that is missing: it fetches the outside
 * sources (`fetchOutsideSources`, `lib/fetch-outside-sources.js`), and
 * installs the programs with the commands that `docs/install-manually.md`
 * gives for the computer's system, which `PROGRAM_INSTALLS` holds: apt's on Linux, Homebrew's on
 * macOS and Chocolatey's on Windows. Then it checks each part again, and
 * exits with 0 when every part is there, after it offers a command to try
 * the tools with (`FIRST_TRY`), and 1 when any is missing.
 *
 * How:
 *
 * - Each answer is a line of the terminal's input: y or yes, in either
 *   case, is yes, and any other line, or the end of the input, is no
 *   (`terminalAsker`). The input is read only while a question waits for
 *   its answer, so that sudo and the package managers read the terminal
 *   alone while they run.
 * - A package manager runs in the terminal, which shows its output and
 *   takes its own questions, such as sudo's for the password, and the run
 *   waits for it to end. On Windows, the run first checks that the
 *   terminal runs as administrator, which Chocolatey needs.
 * - A program installed by a run may be found only in a new terminal,
 *   whose PATH names the folder it was installed in, as on Windows, so
 *   the check that ends the run says so when a program is missing.
 * - The command line is declared here, with commander, rather than in its
 *   start file, so that the tests run it with stand-ins for the terminal,
 *   the programs it runs and Node's fetch, and ask nothing outside the
 *   computer.
 *
 * Fit: `bin/end-user/tlst-install.js` is its start file, the package's
 * bin `tlst-install`, which step 2 of the README's install runs and the
 * message the package's global install ends with names
 * (`lib/after-install.js`).
 */

import { spawnSync } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { Command, CommanderError } from "commander";
import {
  DOWNLOAD_LIMIT_MS,
  fetchOutsideSources,
  keptFileMatches,
  sizeInWords,
} from "./fetch-outside-sources.js";
import { messageOf } from "./message-of.js";
import { OUTSIDE_FILES, outsideFolder } from "./outside-sources.js";

/**
 * How espeak-ng and ffmpeg, with ffmpeg's rubberband filter, are installed
 * on each system that `docs/install-manually.md` covers, by the name Node
 * gives the system (`process.platform`): the package manager, by the name
 * of its command; whether it installs only in a terminal run as
 * administrator; its commands, in the order they run, which a test holds
 * to the doc's; and what to do on a computer that lacks it.
 */
export const PROGRAM_INSTALLS = Object.freeze({
  linux: Object.freeze({
    manager: "apt",
    asAdministrator: false,
    commands: Object.freeze([
      Object.freeze(["sudo", "apt", "update"]),
      Object.freeze(["sudo", "apt", "install", "espeak-ng", "ffmpeg"]),
    ]),
    withoutManager:
      "install espeak-ng and ffmpeg, with its rubberband filter, with the system's own package manager",
  }),
  darwin: Object.freeze({
    manager: "brew",
    asAdministrator: false,
    commands: Object.freeze([
      Object.freeze(["brew", "install", "espeak-ng", "ffmpeg-full"]),
      Object.freeze(["brew", "link", "--force", "--overwrite", "ffmpeg-full"]),
    ]),
    withoutManager:
      "install Homebrew, as https://brew.sh says, and run tlst-install again",
  }),
  win32: Object.freeze({
    manager: "choco",
    asAdministrator: true,
    commands: Object.freeze([
      Object.freeze(["choco", "install", "espeak-ng", "ffmpeg"]),
    ]),
    withoutManager:
      "install Chocolatey, as https://chocolatey.org/install says, and run tlst-install again",
  }),
});

/** The line that says, at the end of the run, that every part is there. */
export const EVERY_PART_THERE = "Everything the tools need is installed.";

/**
 * The command the run offers to try the tools with, once every part is
 * there: the riddle of the Doors of Durin in The Lord of the Rings, "say
 * 'friend' and enter", put to the lexicon, whose answers include mellon,
 * the Elvish word for friend, which opens them. The README's step 3 runs
 * it.
 */
export const FIRST_TRY = "tlst-eldamo-lookup gloss friend";

/** What the run ends with when every part is there. */
const FIRST_TRY_OFFERED = `${EVERY_PART_THERE}
Try them: say "friend" and enter, as at the Doors of Durin in The Lord
of the Rings, and the lexicon's answers include mellon, the Elvish word
that opens them:
  ${FIRST_TRY}`;

/** The address on GitHub of the doc that installs each part by hand. */
export const INSTALL_MANUALLY =
  "https://github.com/nottoseethesun/tolkien-language-and-speech-tools/blob/main/docs/install-manually.md";

/** The lines the run ends with when a part is missing. */
const A_PART_MISSING = `Not everything the tools need is installed. A program installed just now
may be found only in a new terminal: run tlst-install there, and it
checks each part again and installs only what is still missing. The
steps that install each part by hand are at
${INSTALL_MANUALLY}`;

/** An answer that says yes: y or yes, in either case. */
const YES = /^\s*y(?:es)?\s*$/i;

/**
 * What a run of a program to see what it is gave.
 *
 * @typedef {Object} Probe
 * @property {number|null} status - Its exit code, or null when it could not be run
 * @property {string} stdout - What it printed
 */

/**
 * Asks questions in a terminal, each answered with a line of its input.
 * The input is read only while a question waits for its answer; lines
 * that come at once, as from a pipe, answer the questions in turn.
 *
 * @param {import('node:stream').Readable} input - The answers, a line each
 * @param {{write: function(string): void}} output - Takes the questions
 * @returns {{ask: function(string): Promise<boolean>, close: function(): void}} `ask` asks one, and says whether its answer is yes; `close` stops reading the input
 */
export function terminalAsker(input, output) {
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  const unread = [];
  const waiting = [];
  let ended = false;
  lines.on("line", (line) => {
    if (waiting.length > 0) waiting.shift()(line);
    else unread.push(line);
  });
  lines.on("close", () => {
    ended = true;
    while (waiting.length > 0) waiting.shift()(null);
  });
  lines.pause();

  /**
   * The next line of the input, read only now.
   *
   * @returns {Promise<string|null>} The line, or null at the input's end
   */
  async function nextLine() {
    if (unread.length > 0) return unread.shift();
    if (ended) return null;
    lines.resume();
    const line = await new Promise((resolve) => waiting.push(resolve));
    if (!ended) lines.pause();
    return line;
  }

  return {
    async ask(question) {
      output.write(`${question} [y/N] `);
      const line = await nextLine();
      if (line === null) output.write("\n");
      return line !== null && YES.test(line);
    },
    close: () => lines.close(),
  };
}

/**
 * Runs a program to see what it is, keeping what it prints.
 *
 * @param {string} program - The program, by its name on the PATH
 * @param {string[]} args - Its arguments
 * @returns {Probe} What the run gave
 */
export function probeProgram(program, args) {
  const { error, status, stdout } = spawnSync(program, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return { status: error === undefined ? status : null, stdout: stdout ?? "" };
}

/**
 * Runs a program in the terminal, which shows its output and takes its
 * questions, and waits for it to end.
 *
 * @param {string} program - The program, by its name on the PATH
 * @param {string[]} args - Its arguments
 * @returns {string|undefined} What went wrong, or nothing when it ended with exit code 0
 */
export function runInTerminal(program, args) {
  const { error, status, signal } = spawnSync(program, args, {
    stdio: "inherit",
  });
  if (error !== undefined) return messageOf(error);
  if (status === 0) return undefined;
  return status === null
    ? `stopped by ${signal}`
    : `ended with exit code ${status}`;
}

/**
 * The commands that install the programs on a system, as one line.
 *
 * @param {{commands: string[][]}} install - The system's entry of `PROGRAM_INSTALLS`
 * @returns {string} The commands, such as `brew install …, then brew link …`
 */
function commandsInWords({ commands }) {
  return commands.map((command) => command.join(" ")).join(", then ");
}

/**
 * The system's entry of `PROGRAM_INSTALLS`.
 *
 * @param {string} platform - The system, as `process.platform` names it
 * @returns {Object|undefined} The entry, or nothing for a system it does not cover
 */
function installOn(platform) {
  return Object.hasOwn(PROGRAM_INSTALLS, platform)
    ? PROGRAM_INSTALLS[platform]
    : undefined;
}

/**
 * How the programs are installed on a system, in words.
 *
 * @param {string} platform - The system, as `process.platform` names it
 * @returns {string} How, such as `with sudo apt update, then sudo apt install espeak-ng ffmpeg; on a computer without apt, …`
 */
function installedHow(platform) {
  const install = installOn(platform);
  if (install === undefined)
    return `by hand, with the system's own package manager, since the command installs no program on ${platform}`;
  const where = install.asAdministrator
    ? ", in a terminal run as administrator"
    : "";
  return `with ${commandsInWords(install)}${where}; on a computer without ${install.manager}, the command installs neither, and says what to do instead`;
}

/**
 * Words laid in lines no wider than a width, each line after an indent.
 *
 * @param {string} words - The words, with a space between each two
 * @param {string} indent - What starts each line
 * @param {number} width - The most characters a line holds, its indent among them
 * @returns {string} The lines
 */
function wrapped(words, indent, width) {
  const lines = [];
  let line = "";
  for (const word of words.split(" ")) {
    if (line !== "" && indent.length + line.length + 1 + word.length > width) {
      lines.push(indent + line);
      line = "";
    }
    line = line === "" ? word : `${line} ${word}`;
  }
  lines.push(indent + line);
  return lines.join("\n");
}

/**
 * What the help says after the options.
 *
 * @param {import('./outside-sources.js').OutsideFile[]} files - The outside files
 * @param {string} folder - The folder that keeps them
 * @param {string} platform - The system, as `process.platform` names it
 * @param {number} limitMs - How long a download may take
 * @returns {string} The text
 */
function helpAfter(files, folder, platform, limitMs) {
  const bytes = files.reduce((sum, file) => sum + file.bytes, 0);
  const installed = installedHow(platform);
  return `
After npm installs the package, two parts are left, each needed only by
the tools named with it:
  - Eldamo's lexicon and the voices, ${sizeInWords(bytes)}, which tlst-eldamo-lookup
    and tlst-spoken-reading read, fetched into
    ${folder},
    a folder in the one $XDG_DATA_HOME names, or in ~/.local/share when
    that is unset, empty or no absolute path, which an update of the
    tools leaves as it is. Each file comes from the address
    lib/outside-sources.js pins for it, at one commit of the repository
    that publishes it, and is refused unless its size and its SHA-256 are
    those pinned there. A download not complete within ${limitMs / 60_000} minutes
    is stopped and counted as failed. The repo's manifests give each
    source's version and rights: the lexicon's and the Welsh voice's at
    https://github.com/nottoseethesun/tolkien-language-and-speech-tools/blob/main/assets/sindarin/MANIFEST.md,
    and the Finnish voice's at
    https://github.com/nottoseethesun/tolkien-language-and-speech-tools/blob/main/assets/quenya/MANIFEST.md.
  - espeak-ng and ffmpeg, with ffmpeg's rubberband filter, which
${wrapped(`tlst-spoken-reading runs, installed ${installed}.`, "    ", 76)}
The command looks at each part, and asks before it installs one that is
missing: y or yes installs it, and any other answer leaves it as it is.
Then it checks each part again, and says what is there and what is
missing, and, when every part is there, gives a command to try the
tools with, ${FIRST_TRY}. A program installed
just now may be found only in a new terminal: run the command there,
and it checks each part again and installs only what is still missing.

Examples:
  Install what is missing, asking before each part:
    $ tlst-install
  The same, from a clone of the repo:
    $ npm run tlst-install

Exit codes:
  0  every part is there
  1  a part is missing, or an argument or an option the command does not
     take`;
}

/**
 * The outside files the folder does not keep with the SHA-256 pinned for
 * them.
 *
 * @param {import('./outside-sources.js').OutsideFile[]} files - The outside files
 * @param {string} folder - The folder that keeps them
 * @returns {import('./outside-sources.js').OutsideFile[]} Those missing
 */
function filesMissing(files, folder) {
  return files.filter(
    (file) => !keptFileMatches(path.join(folder, file.name), file),
  );
}

/**
 * ffmpeg as the computer has it, in words.
 *
 * @param {Probe} ffmpeg - What `ffmpeg -hide_banner -filters` gave
 * @returns {{ok: boolean, found: string}} Whether the reading tool can run it with the filter, and what was found
 */
function ffmpegFound({ status, stdout }) {
  if (status === null) return { ok: false, found: "not found" };
  if (status !== 0)
    return { ok: false, found: `ended with exit code ${status}` };
  return /\brubberband\b/.test(stdout)
    ? { ok: true, found: "with its rubberband filter" }
    : { ok: false, found: "without its rubberband filter" };
}

/**
 * espeak-ng as the computer has it, in words.
 *
 * @param {Probe} espeakNg - What `espeak-ng --version` gave
 * @returns {{ok: boolean, found: string}} Whether the reading tool can run it, and what was found
 */
function espeakNgFound({ status, stdout }) {
  if (status === null) return { ok: false, found: "not found" };
  if (status !== 0)
    return { ok: false, found: `ended with exit code ${status}` };
  return { ok: true, found: stdout.trim().split("\n")[0] };
}

/**
 * espeak-ng and ffmpeg as the computer has them.
 *
 * @param {function(string, string[]): Probe} probe - Runs a program to see what it is
 * @returns {{name: string, ok: boolean, found: string}[]} Each, by its name
 */
function programsFound(probe) {
  return [
    {
      name: "espeak-ng",
      ...espeakNgFound(probe("espeak-ng", ["--version"])),
    },
    {
      name: "ffmpeg",
      ...ffmpegFound(probe("ffmpeg", ["-hide_banner", "-filters"])),
    },
  ];
}

/**
 * Why the run cannot install the programs on this computer, if it cannot.
 *
 * @param {string} platform - The system, as `process.platform` names it
 * @param {function(string, string[]): Probe} probe - Runs a program to see what it is
 * @returns {string|undefined} Why, or nothing when it can
 */
function whyNotInstalled(platform, probe) {
  const install = installOn(platform);
  if (install === undefined)
    return `tlst-install installs no program on ${platform}: install espeak-ng and ffmpeg, with its rubberband filter, with the system's own package manager`;
  if (probe(install.manager, ["--version"]).status !== 0)
    return `${install.manager} is not on this computer: ${install.withoutManager}`;
  if (install.asAdministrator && probe("net", ["session"]).status !== 0)
    return `${install.manager} installs only in a terminal run as administrator: open one, and run tlst-install there`;
  return undefined;
}

/**
 * Fetches the outside files that are missing, once the user says yes.
 *
 * @param {Object} run - What the run uses, as `runInstall` gives it
 * @returns {Promise<void>}
 */
async function offerOutsideSources({
  ask,
  fetch,
  files,
  folder,
  limitMs,
  stdout,
  stderr,
}) {
  stdout.write(
    "Eldamo's lexicon and the voices, which tlst-eldamo-lookup and tlst-spoken-reading read:\n",
  );
  const missing = filesMissing(files, folder);
  if (missing.length === 0) {
    stdout.write(`  there, in ${folder}\n\n`);
    return;
  }
  const bytes = missing.reduce((sum, file) => sum + file.bytes, 0);
  stdout.write(
    `  ${missing.length} of ${files.length} files to fetch, ${sizeInWords(bytes)}, into ${folder}\n`,
  );
  if (await ask("Fetch them?"))
    await fetchOutsideSources({
      fetch,
      files: missing,
      folder,
      limitMs,
      stdout,
      stderr,
    });
  stdout.write("\n");
}

/**
 * Installs espeak-ng and ffmpeg with the system's package manager, when
 * either is missing, once the user says yes: runs each command in turn,
 * and names each that fails, since one that fails, as an `apt update`
 * that cannot read one of the system's repositories, can leave the next
 * one able to work.
 *
 * @param {Object} run - What the run uses, as `runInstall` gives it
 * @returns {Promise<void>}
 */
async function offerPrograms({ ask, run, probe, platform, stdout, stderr }) {
  stdout.write(
    "espeak-ng and ffmpeg, with its rubberband filter, which tlst-spoken-reading runs:\n",
  );
  const programs = programsFound(probe);
  for (const { name, found } of programs) stdout.write(`  ${name}: ${found}\n`);
  if (programs.every(({ ok }) => ok)) {
    stdout.write("\n");
    return;
  }
  const why = whyNotInstalled(platform, probe);
  if (why !== undefined) {
    stdout.write(`  ${why}\n\n`);
    return;
  }
  const install = installOn(platform);
  if (await ask(`Run ${commandsInWords(install)}?`))
    for (const [program, ...args] of install.commands) {
      const failed = run(program, args);
      if (failed !== undefined)
        stderr.write(`${[program, ...args].join(" ")}: ${failed}\n`);
    }
  stdout.write("\n");
}

/**
 * Checks each part again, and says, a line each, what is there and what is
 * missing.
 *
 * @param {Object} run - What the run uses, as `runInstall` gives it
 * @returns {boolean} Whether every part is there
 */
function checkParts({ files, folder, probe, stdout }) {
  const missing = filesMissing(files, folder);
  const parts = [
    {
      ok: missing.length === 0,
      says: `Eldamo's lexicon and the voices: ${missing.length === 0 ? "there" : `${missing.length} of ${files.length} files missing`}`,
    },
    ...programsFound(probe).map(({ name, ok, found }) => ({
      ok,
      says: `${name}: ${found}`,
    })),
  ];
  stdout.write("Check:\n");
  for (const { ok, says } of parts)
    stdout.write(`  ${ok ? "ok     " : "missing"}  ${says}\n`);
  const everyPart = parts.every(({ ok }) => ok);
  stdout.write(`${everyPart ? FIRST_TRY_OFFERED : A_PART_MISSING}\n`);
  return everyPart;
}

/**
 * Runs the command line of `tlst-install`, declared with commander.
 *
 * @param {string[]} argv - The arguments, as `process.argv`
 * @param {Object} [options] - What it uses, for tests
 * @param {import('node:stream').Readable} [options.input] - The terminal's input, which answers the questions
 * @param {function(string, string[]): (string|undefined)} [options.run] - Runs a program in the terminal (`runInTerminal`)
 * @param {function(string, string[]): Probe} [options.probe] - Runs a program to see what it is (`probeProgram`)
 * @param {string} [options.platform] - The system, as `process.platform` names it
 * @param {function(string, Object): Promise<Response>} [options.fetch] - Does a download
 * @param {import('./outside-sources.js').OutsideFile[]} [options.files] - The outside files
 * @param {string} [options.folder] - The folder that keeps them
 * @param {number} [options.limitMs] - How long a download may take
 * @param {{write: function(string): void}} [options.stdout] - Takes what it prints, the questions among it
 * @param {{write: function(string): void}} [options.stderr] - Takes its messages
 * @returns {Promise<number>} The exit code
 */
export async function runInstall(
  argv,
  {
    input = process.stdin,
    run = runInTerminal,
    probe = probeProgram,
    platform = process.platform,
    fetch = globalThis.fetch,
    files = Object.values(OUTSIDE_FILES),
    folder = outsideFolder(),
    limitMs = DOWNLOAD_LIMIT_MS,
    stdout = process.stdout,
    stderr = process.stderr,
  } = {},
) {
  let exitCode = 0;
  const program = new Command()
    .name("tlst-install")
    .description(
      "Installs what the tools need beside the package, asking, y or n, before each part: Eldamo's lexicon and the voices, and espeak-ng and ffmpeg.",
    )
    .allowExcessArguments(false)
    .exitOverride()
    .configureOutput({
      writeOut: (text) => stdout.write(text),
      writeErr: (text) => stderr.write(text),
    })
    .addHelpText("after", helpAfter(files, folder, platform, limitMs))
    .action(async () => {
      const asker = terminalAsker(input, stdout);
      const uses = { run, probe, platform, fetch, files, folder, limitMs };
      const context = { ...uses, ask: asker.ask, stdout, stderr };
      try {
        await offerOutsideSources(context);
        await offerPrograms(context);
        exitCode = checkParts(context) ? 0 : 1;
      } finally {
        asker.close();
      }
    });
  try {
    await program.parseAsync(argv);
  } catch (thrown) {
    if (thrown instanceof CommanderError) return thrown.exitCode;
    throw thrown;
  }
  return exitCode;
}
