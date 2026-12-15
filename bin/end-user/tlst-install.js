#!/usr/bin/env node
/**
 * The start file of the installer of what the tools need beside the
 * package: `tlst-install`, the package's bin, which
 * `npm run tlst-install` runs in a clone of the repo.
 * @module bin/end-user/tlst-install
 *
 * What: installs, after npm installs the package, the two parts the tools
 * need beside it, asking, y or n, before each: Eldamo's lexicon and the
 * voices, which it fetches, each checked against the SHA-256 this repo
 * pins, and espeak-ng and ffmpeg, which it installs with the system's
 * package manager. Then it checks each part. `--help` gives its examples
 * and exit codes.
 *
 * How: `runInstall` in `lib/install.js` declares the command line with
 * commander and does the work. This file sets the run to end quietly
 * when the program reading its output stops reading, runs it, and exits
 * with its exit code.
 */

import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import { runInstall } from "../../lib/install.js";

endQuietlyWhenOutputCloses();

process.exitCode = await runInstall(process.argv);
