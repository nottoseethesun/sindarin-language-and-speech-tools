/**
 * The builder of a listening page: `npm run listening-page -- …`.
 * @module bin/end-user/listening-page
 *
 * What: writes a web page that plays the spoken reading of a caption in
 * Sindarin and shows the caption's words, with a copy of the reading,
 * into a folder, for a project to copy into its own repo and publish
 * with its own build of GitHub Pages. `--help` gives its options,
 * examples and exit codes; `docs/architecture.md` says what the page
 * holds and how it is built.
 *
 * How: `lib/listening-page.js` reads the caption's files, writes its
 * words into the page this repo keeps, and writes the folder. This file
 * declares the command line with commander and prints each file written.
 * It sets the run to end quietly when the program reading its output
 * stops reading.
 */

import path from "node:path";
import { Command } from "commander";
import { endQuietlyWhenOutputCloses } from "crypto-price-fetchers/lib/closed-output";
import { buildListeningPage } from "../../lib/listening-page.js";

/** What the help says after the options. */
const HELP_AFTER = `
A listening page is a web page with a player, which plays a caption's
reading when its play button is pressed, above the caption's words in
Sindarin and in English and the sources they were made from. GitHub shows
no player for an audio file kept in a repo, so a project's README links to
such a page of the project's own site on GitHub Pages. This command writes
the page, as index.html, and a copy of the reading into the folder named.
It publishes nothing: the folder is copied into the project's repo, whose
own build of GitHub Pages publishes it.

The page file gives the page's own words: the project and its address, the
heading, the introduction, the note on the voice, the words that introduce
the Sindarin, and the name the reading takes beside the page. The gloss
gives the caption: its Sindarin sentences and the English each renders.
The folder must be new, empty, or hold an earlier build alone.

Examples:
  The page of the worked example, in a new folder beside the repo:
    $ npm run listening-page -- --page assets/sindarin/caption.page.json --gloss assets/sindarin/caption.gloss.json --reading assets/sindarin/caption.reading.mp3 --out ../listening-page
  The same, with node, into the folder of a project's site:
    $ node bin/end-user/listening-page.js --page assets/sindarin/caption.page.json --gloss assets/sindarin/caption.gloss.json --reading assets/sindarin/caption.reading.mp3 --out ~/code/a-project/pages-site

Exit codes:
  0  the page and the reading were written, and each file's path printed
  1  a mistake in the arguments, a file that is not there, could not be
     read or that its check refused, or a folder that holds other files`;

/**
 * Builds the command line.
 *
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand() {
  return new Command("listening-page")
    .description(
      "Builds a listening page, a web page that plays the spoken reading of a caption in Sindarin and shows the caption's words, in a folder for a project to copy into its repo and publish.",
    )
    .requiredOption(
      "--page <file>",
      "the JSON file of the page's own words: project, heading, introduction and the rest (required)",
    )
    .requiredOption(
      "--gloss <file>",
      "the JSON file of the caption: its Sindarin sentences, each under `sindarin`, and the English each renders, under `english` (required)",
    )
    .requiredOption(
      "--reading <file>",
      "the caption's reading, an MP3 file (required)",
    )
    .requiredOption(
      "--out <folder>",
      "the folder to write the page and the reading into (required)",
    )
    .addHelpText("after", HELP_AFTER)
    .action((options) => {
      try {
        const names = buildListeningPage({
          pageFile: options.page,
          glossFile: options.gloss,
          readingFile: options.reading,
          folder: options.out,
        });
        for (const name of names) console.log(path.join(options.out, name));
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
}

endQuietlyWhenOutputCloses();
await buildCommand().parseAsync(process.argv);
