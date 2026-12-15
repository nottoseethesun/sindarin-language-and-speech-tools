/**
 * The folders in the user's home that hold the user's own files: the
 * user's settings, and the outside sources the fetch command keeps.
 * @module lib/home-folders
 *
 * What: the tools run from the folder npm installs them in, which npm
 * empties and fills again at each update, or from a clone of the repo. The
 * files that are the user's, a `config.json` and the outside sources,
 * are kept apart from either, in two folders of the user's home that every
 * update keeps: as the XDG Base Directory Specification, which most
 * command-line tools on Linux and macOS follow, sets out, settings in a
 * folder of their own under `$XDG_CONFIG_HOME`, and data under
 * `$XDG_DATA_HOME`. When a variable is unset, empty or not an absolute
 * path, the specification's own folder stands in for it: `~/.config` for
 * settings, `~/.local/share` for data. Each of the two holds a folder of
 * the repo's name, `tolkien-language-and-speech-tools`.
 *
 * How: each function reads the environment and the home folder when it
 * is called, so a test hands it its own.
 *
 * Fit: `lib/languages.js` reads the user's `config.json` from
 * `settingsFolder`, and `lib/outside-sources.js` keeps the outside sources
 * in `dataFolder`. The module reads nothing as it loads.
 */

import os from "node:os";
import path from "node:path";

/** The folder of the repo's name that each of the two folders holds. */
export const TOOLS_FOLDER = "tolkien-language-and-speech-tools";

/**
 * The folder a variable of the XDG Base Directory Specification names,
 * or the specification's own when the variable is unset, empty or not an
 * absolute path.
 *
 * @param {string|undefined} named - The variable's value
 * @param {string} specified - The specification's own folder for it
 * @returns {string} The folder
 */
function baseFolder(named, specified) {
  return named !== undefined && path.isAbsolute(named) ? named : specified;
}

/**
 * The folder that holds the user's settings, the user's `config.json`.
 *
 * @param {Object<string, string|undefined>} [environment] - The variables to read: the process's, unless a test gives others
 * @param {string} [home] - The user's home folder: Node's, unless a test gives another
 * @returns {string} `tolkien-language-and-speech-tools` in `$XDG_CONFIG_HOME`, or in `~/.config`
 */
export function settingsFolder(environment = process.env, home = os.homedir()) {
  return path.join(
    baseFolder(environment.XDG_CONFIG_HOME, path.join(home, ".config")),
    TOOLS_FOLDER,
  );
}

/**
 * The folder that holds the user's data, the outside sources among it.
 *
 * @param {Object<string, string|undefined>} [environment] - The variables to read: the process's, unless a test gives others
 * @param {string} [home] - The user's home folder: Node's, unless a test gives another
 * @returns {string} `tolkien-language-and-speech-tools` in `$XDG_DATA_HOME`, or in `~/.local/share`
 */
export function dataFolder(environment = process.env, home = os.homedir()) {
  return path.join(
    baseFolder(environment.XDG_DATA_HOME, path.join(home, ".local", "share")),
    TOOLS_FOLDER,
  );
}
