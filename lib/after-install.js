/**
 * The message the package's install ends with: that more is left to
 * install, and the command that installs it, `tlst-install`.
 * @module lib/after-install
 *
 * What: `tellOfTheStepsLeft` writes the message to the terminal when npm
 * installs the package globally, and leaves it out at any other install: when a project installs the
 * package as a dependency, and when `npm ci` runs the same script in a
 * clone of the repo. npm 11 shows what an install script prints only when
 * the script fails, so the message goes to the terminal itself, which
 * `terminalOf` names: `/dev/tty` on Linux and macOS, and the console on
 * Windows. With no terminal, as in CI, the message is left out.
 *
 * Fit: `bin/after-install.js`, the package's `postinstall`, calls it.
 * npm 12 runs no install script that the install does not allow
 * ([Its Dependencies](../docs/publishing-to-npm.md#its-dependencies)), so
 * with npm 12 the message shows only when the user allows the package's
 * script.
 */

import fs from "node:fs";

/** The message, in the owner's words. */
export const STEPS_LEFT =
  "More components are required to be installed.  Run `tlst-install` to install them.";

/**
 * The terminal a program can write to while its output is piped elsewhere.
 *
 * @param {string} platform - The platform, as `process.platform` names it
 * @returns {string} The terminal's path: the console's on Windows, `/dev/tty` elsewhere
 */
export function terminalOf(platform) {
  return platform === "win32" ? "\\\\.\\CONOUT$" : "/dev/tty";
}

/**
 * Writes the message to the terminal when npm installs the package
 * globally. It throws nothing: a message it cannot write is left out, so
 * the install never fails for it.
 *
 * @param {Object<string, string|undefined>} env - The environment npm runs the script in, whose `npm_config_global` is `true` at a global install
 * @param {string} terminal - The terminal to write to (`terminalOf`), which must exist
 * @returns {boolean} Whether the message was written
 */
export function tellOfTheStepsLeft(env, terminal) {
  if (env.npm_config_global !== "true") return false;
  try {
    fs.writeFileSync(terminal, `\n${STEPS_LEFT}\n\n`, { flag: "r+" });
    return true;
  } catch {
    return false;
  }
}
