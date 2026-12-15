#!/usr/bin/env node
/**
 * The lookup in Eldamo's data file: `tlst-eldamo-lookup <command> [terms…]`,
 * the package's bin, which `npm run tlst-eldamo-lookup -- <command> [terms…]`
 * runs in a clone of the repo.
 * @module bin/end-user/tlst-eldamo-lookup
 *
 * What: lists the words of one of Tolkien's languages, in Eldamo, the
 * lexicon of his languages, whose English gloss or Elvish form has a
 * term, each with the stage of the language it comes from and Eldamo's
 * mark for how far it is attested; prints the language's grammar
 * articles; and counts the entries under each mark. `--help` gives its
 * commands, options, examples and exit codes; `docs/language/translating.md` says
 * what it is used for.
 *
 * How: the reading of the data file and the matching are in
 * `lib/eldamo-lookup.js`. This file declares the command line with
 * commander and prints what the lookup finds. The language is the one
 * `--language` names, of those the repo's settings define
 * (`lib/languages.js`), or the one the settings name when the option is
 * left out. The data file it reads is the copy
 * `tlst-install` keeps (`lib/outside-sources.js`),
 * unless `--data-file` names another. It sets the run to end quietly when
 * the program reading its output stops reading.
 */

import { Argument, Command, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "../../lib/closed-output.js";
import {
  LISTING_LIMIT,
  entriesWith,
  glossMatches,
  grammarArticles,
  lineOf,
  markCounts,
  readEntries,
  wordMatches,
} from "../../lib/eldamo-lookup.js";
import { settingsFolder } from "../../lib/home-folders.js";
import {
  commandLineSettings,
  languageOf,
  languagesHelp,
} from "../../lib/languages.js";
import {
  OUTSIDE_FILES,
  keptPath,
  outsideFileAt,
} from "../../lib/outside-sources.js";

/**
 * What the help says after the options.
 *
 * @param {{languages: Object<string, object>}} settings - The repo's settings, which define the languages
 * @returns {string} The text
 */
function helpAfter(settings) {
  return `
The data file is eldamo-data.xml, the one file in which Eldamo publishes
its content. This repo does not keep it: tlst-install fetches it
to ${keptPath(OUTSIDE_FILES.lexicon)},
where the lookup reads it unless --data-file names another copy.

Eldamo files each word under a stage of its language, by a code. The
languages --language takes, each with the stages that are read for it,
the first of which is listed first and gives the grammar articles:
${languagesHelp(settings)}
config-example.json, which ships with the tools, defines them and names
the one taken when --language is left out; your config.json, in
${settingsFolder()},
adds languages of your own and may name another.

Each entry is listed on a line with its stage's code, Eldamo's mark for
how far the word is attested, the older start of a word that once began
with mb, nd or ng, as [nd-], and the word Eldamo recommends instead,
after ⚠. The marks: none,
the word is in Tolkien's writing; # derived from attested words by grammar
or as part of a compound; * reconstructed by comparison with other words;
^ reformulated from an early version of the language; ? speculative;
‽ Tolkien's own question mark; ! a neologism by an author other than
Tolkien; † archaic or poetic; - deleted by Tolkien; | in a passage Tolkien
deleted. A listing stops after ${LISTING_LIMIT} entries and says how many more there
are.

Commands:
  gloss <terms…>   list the words whose English gloss has each term as a
                   whole word, or as part of one with --part
  word <terms…>    list the words whose Elvish form is each term, or has
                   it in it with --part
  grammar [title]  list the titles of the language's grammar articles, or
                   print the one named
  marks            count the entries of each stage under each mark

Examples:
  The words that mean moon, then those that mean waterfall:
    $ tlst-eldamo-lookup gloss moon waterfall
  The entries of talan, one for each stage that has it, with their sources
  and Eldamo's notes:
    $ tlst-eldamo-lookup word talan --notes
  The entry of a name, which a listing leaves out without --names:
    $ tlst-eldamo-lookup word Imladris --names
  Every word with ithil in it, from a clone of the repo, through npm:
    $ npm run tlst-eldamo-lookup -- word ithil --part
  The titles of the grammar articles, then one article:
    $ tlst-eldamo-lookup grammar
    $ tlst-eldamo-lookup grammar "soft mutation"
  Every word with ithil in it, with the language named:
    $ tlst-eldamo-lookup --language sindarin word ithil --part
  How many entries each stage has under each mark, in a copy of the data
  file kept in another folder:
    $ tlst-eldamo-lookup --data-file ~/eldamo/eldamo-data.xml marks

Exit codes:
  0  something was found and printed
  1  nothing was found, a mistake in the arguments, a settings file that
     its check refused, or a data file that is not there or could not be
     read`;
}

/**
 * Prints the entries that have each term.
 *
 * @param {object[]} entries - The entries of the data file
 * @param {function(object, string, boolean): boolean} matches - `glossMatches` or `wordMatches`
 * @param {string[]} terms - The terms
 * @param {{part?: boolean, names?: boolean, notes?: boolean}} options - The command line's options
 * @returns {boolean} Whether any term found an entry
 */
function list(entries, matches, terms, options) {
  let found = false;
  for (const term of terms) {
    const hits = entriesWith(entries, matches, term, options);
    console.log(`=== ${term}`);
    for (const entry of hits.slice(0, LISTING_LIMIT)) {
      console.log(lineOf(entry));
      if (options.notes === true) {
        if (entry.see.length > 0)
          console.log(`      see: ${entry.see.join(", ")}`);
        if (entry.sources.length > 0)
          console.log(`      sources: ${entry.sources.join("; ")}`);
        if (entry.notes !== "") console.log(`      notes: ${entry.notes}`);
      }
    }
    if (hits.length > LISTING_LIMIT)
      console.log(`   … ${hits.length - LISTING_LIMIT} more`);
    if (hits.length === 0) console.log("   (none)");
    found = found || hits.length > 0;
  }
  return found;
}

/**
 * Prints the titles of the grammar articles, or the one named.
 *
 * @param {object[]} entries - The entries of the data file
 * @param {string|undefined} title - The article's title, or undefined for the list of titles
 * @returns {boolean} Whether anything was printed
 */
function grammar(entries, title) {
  const articles = grammarArticles(entries);
  if (title === undefined) {
    for (const article of articles)
      console.log(`${article.title}  (${article.text.length} characters)`);
    return articles.length > 0;
  }
  const named = articles.filter(
    (article) => article.title === title.toLowerCase(),
  );
  for (const article of named) console.log(article.text);
  return named.length > 0;
}

/**
 * Prints how many entries each stage has under each mark.
 *
 * @param {object[]} entries - The entries of the data file
 * @returns {boolean} Whether anything was printed
 */
function marks(entries) {
  const counts = markCounts(entries);
  for (const { stage, mark, count } of counts) {
    const shown = mark === "" ? "(none)" : mark;
    console.log(`${stage.padStart(2)}  ${shown.padEnd(6)} ${count}`);
  }
  return counts.length > 0;
}

/**
 * Says why the terms do not fit the command, if they do not.
 *
 * @param {string} name - The command
 * @param {string[]} terms - The terms after it
 * @returns {?string} The mistake, or null
 */
function termsMistake(name, terms) {
  if ((name === "gloss" || name === "word") && terms.length === 0)
    return `${name} takes at least one term`;
  if (name === "grammar" && terms.length > 1)
    return "grammar takes one title, in quotation marks when it has a space";
  if (name === "marks" && terms.length > 0)
    return "marks takes nothing after it";
  return null;
}

/**
 * Builds the command line.
 *
 * @param {{settings: {language: string, languages: Object<string, object>}, refusal: ?string}} read - The repo's settings, and why the user's were refused, if they were (`commandLineSettings`)
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand({ settings, refusal }) {
  const command = new Command("tlst-eldamo-lookup")
    .description(
      "Looks the words of one of Tolkien's languages up in Eldamo's data file, the lexicon of his languages, by English gloss or Elvish form, and prints the language's grammar articles.",
    )
    .addOption(
      new Option(
        "--language <language>",
        "the language whose words are looked up",
      )
        .choices(Object.keys(settings.languages))
        .default(settings.language),
    )
    .addOption(
      new Option(
        "--data-file <file>",
        "Eldamo's data file, eldamo-data.xml",
      ).default(
        keptPath(OUTSIDE_FILES.lexicon),
        "the copy tlst-install fetches",
      ),
    )
    .addArgument(
      new Argument("<command>", "what to do: see Commands below").choices([
        "gloss",
        "word",
        "grammar",
        "marks",
      ]),
    )
    .argument(
      "[terms...]",
      "for gloss and word, one or more terms; for grammar, an article's title; for marks, nothing",
    )
    .option(
      "--part",
      "with gloss or word: take a term that is part of a word too",
    )
    .option(
      "--names",
      "with gloss or word: list names and phrases too, which are left out otherwise",
    )
    .option(
      "--notes",
      "with gloss or word: show each entry's sources and Eldamo's notes too",
    )
    .addHelpText("after", helpAfter(settings))
    .action((name, terms, options, run) => {
      const mistake = termsMistake(name, terms);
      if (mistake !== null) run.error(`error: ${mistake}`);
      try {
        const { stages } = languageOf(settings, options.language);
        const entries = readEntries(
          outsideFileAt(options.dataFile, "--data-file"),
          stages.map((stage) => stage.code),
        );
        const found = {
          gloss: () => list(entries, glossMatches, terms, options),
          word: () => list(entries, wordMatches, terms, options),
          grammar: () => grammar(entries, terms[0]),
          marks: () => marks(entries),
        }[name]();
        if (!found) process.exitCode = 1;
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
 * says why on stderr and sets exit code 1, and the lookup runs nothing,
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
