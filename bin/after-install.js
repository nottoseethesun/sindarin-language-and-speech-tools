#!/usr/bin/env node
/**
 * What npm runs after it installs the package, the package's
 * `postinstall`: `node bin/after-install.js`.
 * @module bin/after-install
 *
 * What: when npm installs the package globally, it tells the user, in the
 * terminal, that more is left to install, and that `tlst-install`
 * installs it (`lib/after-install.js`). `--help` gives its examples and
 * exit codes.
 *
 * How: declares the command line with commander, sets the run to end
 * quietly when the program reading its output stops reading, and writes
 * the message. A message it cannot write is left out, so the install
 * never fails for it.
 */

import { Command } from "commander";
import { endQuietlyWhenOutputCloses } from "../lib/closed-output.js";
import { tellOfTheStepsLeft, terminalOf } from "../lib/after-install.js";

/** What the help says after the options. */
const HELP_AFTER = `
npm runs it after it installs the package, as the package's postinstall
script. At a global install, such as
npm install --global tolkien-language-and-speech-tools, it writes to the
terminal that more is left to install, and that tlst-install installs
it. Step 2 of the README's install skips it, with --ignore-scripts, since
its reader is following the steps already. npm 11 shows what an install
script prints only when the script fails, so it writes to the terminal
itself. At any other install, such as npm ci in a clone of the repo, and
with no terminal, as in CI, it writes nothing.

Examples:
  What npm runs, in the package's folder, after it installs the package:
    $ node bin/after-install.js

Exit codes:
  0  the message was written, or left out
  1  a mistake in the arguments, which npm never gives`;

/**
 * Builds the command line.
 *
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand() {
  return new Command("after-install")
    .description(
      "Tells the user, after npm installs tolkien-language-and-speech-tools globally, that more is left to install, and that tlst-install installs it.",
    )
    .addHelpText("after", HELP_AFTER)
    .action(() => {
      tellOfTheStepsLeft(process.env, terminalOf(process.platform));
    });
}

endQuietlyWhenOutputCloses();
await buildCommand().parseAsync(process.argv);
