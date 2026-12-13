/**
 * What a test hands a command line it starts, so that the command line
 * reads an owner's `config.json` of the test's own in place of the one at
 * the repo's top folder, which is the owner's and which no test may read.
 * @module test/helpers/own-settings
 *
 * The stand-in is crypto-price-fetchers' preload of stand-in settings
 * (`crypto-price-fetchers/lib/stand-in-settings`): the environment given
 * here loads it into the command line's process, where a read of the
 * repo's `config.json` gives the text the test names, whether the
 * computer holds that file or not. The shipped defaults,
 * `config-example.json`, are read as the repo keeps them.
 */

import { fileURLToPath } from "node:url";
import {
  STAND_IN_SETTINGS_PRELOAD,
  standInSettings,
} from "crypto-price-fetchers/lib/stand-in-settings";

/**
 * The environment that hands a command line an owner's `config.json` of
 * the test's own.
 *
 * @param {object|string} [own] - What the file holds: settings, written as JSON, or the file's text as it is; no settings when left out
 * @returns {Object<string, string>} The variables, to lay over the environment the command line runs in
 */
export function ownSettingsEnv(own = {}) {
  const ownFile = fileURLToPath(new URL("../../config.json", import.meta.url));
  return {
    NODE_OPTIONS: `--import=${STAND_IN_SETTINGS_PRELOAD}`,
    ...standInSettings({
      [ownFile]: typeof own === "string" ? own : JSON.stringify(own),
    }),
  };
}
