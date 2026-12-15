#!/usr/bin/env node
/**
 * The builder of a listening page: `tlst-listening-page …`, the package's
 * bin, which `npm run tlst-listening-page -- …` runs in a clone of the repo.
 * @module bin/end-user/tlst-listening-page
 *
 * What: writes a web page that plays the spoken reading of a caption in
 * one of Tolkien's languages and shows the caption's words, with a copy
 * of the reading, into a folder, for a project to copy into its own repo
 * and publish with its own build of GitHub Pages. `--help` gives its
 * options, examples and exit codes; `docs/architecture.md` says what the
 * page holds and how it is built.
 *
 * How: `lib/listening-page.js` reads the caption's files, writes its
 * words into the page this repo keeps, and writes the folder. This file
 * declares the command line with commander and prints each file written.
 * The caption's language is the one `--language` names, of those the
 * repo's settings define (`lib/languages.js`), or the one the settings
 * name when the option is left out. It sets the run to end quietly when
 * the program reading its output stops reading.
 */

import path from "node:path";
import { Command, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import { commandLineSettings, languageOf } from "../../lib/languages.js";
import { buildListeningPage } from "../../lib/listening-page.js";

/** What the help says after the options. */
const HELP_AFTER = `
A listening page is a web page with a player, which plays a caption's
reading when its play button is pressed, above the caption's words in its
language and in English and the sources they were made from. GitHub shows
no player for an audio file kept in a repo, so a project's README links to
such a page of the project's own site on GitHub Pages. This command writes
the page, as index.html, and a copy of the reading into the folder named.
It publishes nothing: the folder is copied into the project's repo, whose
own build of GitHub Pages publishes it.

The page file gives the page's own words: the project and its address, the
heading, the introduction, the note on the voice, the words that introduce
the caption in its language, and the name the reading takes beside the
page. The gloss gives the caption: its sentences in the language, each
under the language's key, and the English each renders. The language is
one that config-example.json, which ships with the tools, defines, or
that your config.json adds, in tolkien-language-and-speech-tools/
in the folder $XDG_CONFIG_HOME names, or in ~/.config when that is
unset, empty or no absolute path; the page takes the language's name and its
tag from there. The folder must be new, empty, or hold an earlier build
alone.

Examples:
  The page of a caption, in a new folder beside the folder it is run in:
    $ tlst-listening-page --page caption.page.json --gloss caption.gloss.json --reading caption.reading.mp3 --out ../listening-page
  From a clone of the repo, the page of the worked example, with the
  language named, into the folder of a project's site:
    $ npm run tlst-listening-page -- --language sindarin --page assets/sindarin/caption.page.json --gloss assets/sindarin/caption.gloss.json --reading assets/sindarin/caption.reading.mp3 --out ~/code/a-project/pages-site

Exit codes:
  0  the page and the reading were written, and each file's path printed
  1  a mistake in the arguments, a file that is not there, could not be
     read or that its check refused, or a folder that holds other files`;

/**
 * Builds the command line.
 *
 * @param {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} read - The repo's settings, and why the user's were refused, if they were (`commandLineSettings`)
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand({ settings, refusal }) {
  const command = new Command("tlst-listening-page")
    .allowExcessArguments(false)
    .description(
      "Builds a listening page, a web page that plays the spoken reading of a caption in one of Tolkien's languages and shows the caption's words, in a folder for a project to copy into its repo and publish.",
    )
    .requiredOption(
      "--page <file>",
      "the JSON file of the page's own words: project, heading, introduction and the rest (required)",
    )
    .requiredOption(
      "--gloss <file>",
      "the JSON file of the caption: its sentences in the language, each under the language's key, and the English each renders, under `english` (required)",
    )
    .requiredOption(
      "--reading <file>",
      "the caption's reading, an MP3 file (required)",
    )
    .requiredOption(
      "--out <folder>",
      "the folder to write the page and the reading into (required)",
    )
    .addOption(
      new Option("--language <language>", "the caption's language")
        .choices(Object.keys(settings.languages))
        .default(settings.language),
    )
    .addHelpText("after", HELP_AFTER)
    .action((options) => {
      try {
        const names = buildListeningPage({
          pageFile: options.page,
          glossFile: options.gloss,
          readingFile: options.reading,
          folder: options.out,
          language: languageOf(settings, options.language),
        });
        for (const name of names) console.log(path.join(options.out, name));
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
      }
    });
  if (refusal !== null)
    command.hook("preAction", (run) => run.error(`Error: ${refusal}`));
  return command;
}

/**
 * Reads the repo's settings. When the shipped defaults are refused, it
 * says why on stderr and sets exit code 1, and the builder runs nothing,
 * `--help` among the runs it refuses.
 *
 * @returns {?{settings: object, refusal: ?string}} The settings, as `commandLineSettings` gives them, or null when the shipped defaults are refused
 */
function settingsRead() {
  try {
    return commandLineSettings();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
    return null;
  }
}

endQuietlyWhenOutputCloses();
const read = settingsRead();
if (read !== null) await buildCommand(read).parseAsync(process.argv);
