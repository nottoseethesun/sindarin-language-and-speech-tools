/**
 * The lookup in Eldamo's data file:
 * `npm run eldamo-lookup -- <command> [terms…]`.
 * @module bin/end-user/eldamo-lookup
 *
 * What: lists the Sindarin words of Eldamo, the lexicon of Tolkien's
 * languages, whose English gloss or Elvish form has a term, each with the
 * stage of the language it comes from and Eldamo's mark for how far it is
 * attested; prints the Sindarin grammar articles; and counts the entries
 * under each mark. `--help` gives its commands, options, examples and exit
 * codes; `docs/translating.md` says what it is used for.
 *
 * How: the reading of the data file and the matching are in
 * `lib/eldamo-lookup.js`. This file declares the command line with
 * commander and prints what the lookup finds. The data file it reads is
 * the copy `npm run fetch-outside-sources` keeps
 * (`lib/outside-sources.js`), unless `--data-file` names another. It sets
 * the run to end quietly when the program reading its output stops
 * reading.
 */

import { Argument, Command, Option } from "commander";
import { endQuietlyWhenOutputCloses } from "crypto-price-fetchers/lib/closed-output";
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
import {
  OUTSIDE_FILES,
  keptPath,
  outsideFileAt,
} from "../../lib/outside-sources.js";

/** What the help says after the options. */
const HELP_AFTER = `
The data file is eldamo-data.xml, the one file in which Eldamo publishes
its content. This repo does not keep it: npm run fetch-outside-sources
fetches it into outside-sources/ at the repo's top folder, where the
lookup reads it unless --data-file names another copy. Each entry is
listed on a line with its stage (s Sindarin,
n Noldorin, ns neo-Sindarin), Eldamo's mark for how far the word is
attested, the older start of a word that once began with mb, nd or ng, as
[nd-], and the word Eldamo recommends instead, after ⚠. The marks: none,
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
  grammar [title]  list the titles of the Sindarin grammar articles, or
                   print the one named
  marks            count the entries of each stage under each mark

Examples:
  The words that mean moon, then those that mean waterfall:
    $ node bin/end-user/eldamo-lookup.js gloss moon waterfall
  The entries of talan, one for each stage that has it, with their sources
  and Eldamo's notes:
    $ node bin/end-user/eldamo-lookup.js word talan --notes
  The entry of a name, which a listing leaves out without --names:
    $ node bin/end-user/eldamo-lookup.js word Imladris --names
  Every word with ithil in it, through npm:
    $ npm run eldamo-lookup -- word ithil --part
  The titles of the grammar articles, then one article:
    $ node bin/end-user/eldamo-lookup.js grammar
    $ node bin/end-user/eldamo-lookup.js grammar "soft mutation"
  How many entries each stage has under each mark, in a copy of the data
  file kept in another folder:
    $ node bin/end-user/eldamo-lookup.js --data-file ~/eldamo/eldamo-data.xml marks

Exit codes:
  0  something was found and printed
  1  nothing was found, a mistake in the arguments, or a data file that
     is not there or could not be read`;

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
 * @returns {import('commander').Command} The command, with its action
 */
function buildCommand() {
  return new Command("eldamo-lookup")
    .description(
      "Looks Sindarin words up in Eldamo's data file, the lexicon of Tolkien's languages, by English gloss or Elvish form, and prints its Sindarin grammar articles.",
    )
    .addOption(
      new Option(
        "--data-file <file>",
        "Eldamo's data file, eldamo-data.xml",
      ).default(
        keptPath(OUTSIDE_FILES.lexicon),
        "the copy npm run fetch-outside-sources fetches",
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
    .addHelpText("after", HELP_AFTER)
    .action((name, terms, options, command) => {
      const mistake = termsMistake(name, terms);
      if (mistake !== null) command.error(`error: ${mistake}`);
      try {
        const entries = readEntries(
          outsideFileAt(options.dataFile, "--data-file"),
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
}

endQuietlyWhenOutputCloses();
await buildCommand().parseAsync(process.argv);
