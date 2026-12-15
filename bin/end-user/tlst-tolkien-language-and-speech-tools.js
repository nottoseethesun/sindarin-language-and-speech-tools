#!/usr/bin/env node
/**
 * The command named for the package: `tlst-tolkien-language-and-speech-tools`,
 * the package's bin, whose `--print-readme` prints the README.
 * @module bin/end-user/tlst-tolkien-language-and-speech-tools
 *
 * What: prints the README that ships with the package, the User Manual of
 * its tools, so that a user who installed the package from npm reads it
 * in the terminal. Without the option, it prints its help, which lists
 * the package's commands, each of which answers `--help`; says how to read
 * the README on this computer, a screen at a time, and where its file is;
 * and gives the addresses on GitHub of the README and of `docs/`, with its
 * examples and exit codes. No other command line takes the option.
 *
 * How: declares the command line with commander and reads `README.md`
 * from the package's top folder, two folders above this file. It sets the
 * run to end quietly when the program reading its output stops reading.
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";

/** The repo on GitHub, which the repository field of package.json names. */
const REPO_ON_GITHUB =
  "https://github.com/nottoseethesun/tolkien-language-and-speech-tools";

/**
 * The package's commands, as the bin field of package.json names them,
 * each with what it does, in the order a user first runs them.
 */
const COMMANDS = Object.freeze({
  "tlst-install": "installs what the tools need beside the package",
  "tlst-eldamo-lookup": "looks words up in Eldamo's lexicon",
  "tlst-text-sounds": "prints a text as its sounds",
  "tlst-spoken-reading": "speaks a text into an MP3 file",
  "tlst-listening-page": "builds a web page that plays a reading",
  "tlst-tolkien-language-and-speech-tools": "prints the README",
});

/**
 * The README's file, in the package's top folder.
 *
 * @returns {URL} Its address on this computer
 */
function readmeFile() {
  return new URL("../../README.md", import.meta.url);
}

/**
 * What the help says after the options: the package's commands, how to
 * read the README on this computer and where its file is, the addresses
 * of the README and the docs on GitHub, the examples and the exit codes.
 *
 * @returns {string} The text
 */
function helpAfter() {
  const width = Math.max(...Object.keys(COMMANDS).map((name) => name.length));
  const commands = Object.entries(COMMANDS)
    .map(([name, does]) => `  ${name.padEnd(width)}  ${does}`)
    .join("\n");
  return `
The package's commands, each run by its name, and each answering --help
with its options, examples and exit codes:
${commands}

The User Manual is the README, in Markdown. To read it on this computer,
a screen at a time, run the first example below on Linux and macOS, or
the second on Windows: the space bar shows the next screen, and q quits.
Its file, which a text editor or a Markdown viewer opens, is:
  ${fileURLToPath(readmeFile())}
It and the docs, on how the tools work and on the languages themselves,
are on GitHub too:
  README  ${REPO_ON_GITHUB}/blob/main/README.md
  docs    ${REPO_ON_GITHUB}/tree/main/docs

Examples:
  The User Manual, a screen at a time, on Linux and macOS:
    $ tlst-tolkien-language-and-speech-tools --print-readme | less
  The User Manual, a screen at a time, on Windows:
    $ tlst-tolkien-language-and-speech-tools --print-readme | more
  The User Manual, whole:
    $ tlst-tolkien-language-and-speech-tools --print-readme

Exit codes:
  0  the README, or this help, was printed
  1  a mistake in the arguments, or a README that could not be read`;
}

/**
 * Builds the command line.
 *
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand() {
  const command = new Command("tlst-tolkien-language-and-speech-tools")
    .description(
      "Prints the README of tolkien-language-and-speech-tools, the User Manual of its tools.",
    )
    .option("--print-readme", "print the README, in Markdown")
    .allowExcessArguments(false)
    .addHelpText("after", helpAfter())
    .action(({ printReadme }) => {
      if (!printReadme) {
        command.outputHelp();
        return;
      }
      try {
        process.stdout.write(fs.readFileSync(readmeFile(), "utf8"));
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
  return command;
}

endQuietlyWhenOutputCloses();
await buildCommand().parseAsync(process.argv);
