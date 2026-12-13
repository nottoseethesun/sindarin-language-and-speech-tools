/**
 * The start file of the fetch of the outside sources:
 * `npm run fetch-outside-sources`.
 * @module bin/end-user/fetch-outside-sources
 *
 * What: fetches the files two of the tools read and the repo does not
 * keep, Eldamo's data file and the Piper voices with their settings, into
 * `outside-sources/` at the repo's top folder, each refused unless its
 * SHA-256 is the one `lib/outside-sources.js` pins. `--help` gives its
 * examples and exit codes.
 *
 * How: `runFetchOutsideSources` in `lib/fetch-outside-sources.js`
 * declares the command line with commander and does the work. This file
 * sets the run to end quietly when the program reading its output stops
 * reading, runs it, and exits with its exit code.
 */

import { endQuietlyWhenOutputCloses } from "crypto-price-fetchers/lib/closed-output";
import { runFetchOutsideSources } from "../../lib/fetch-outside-sources.js";

endQuietlyWhenOutputCloses();

process.exitCode = await runFetchOutsideSources(process.argv);
