# tolkien-language-and-speech-tools — notes for Claude

## Conventions

Follow the coding standards of LP Ranger, the owner's bot that manages his
9mm V3 liquidity positions: its `CLAUDE.md` and everything under
`docs/claude/`, in [nottoseethesun/lp-ranger](https://github.com/nottoseethesun/lp-ranger)
or its local clone, which is at `~/code/lp-ranger-project/lp-ranger/` on the
owner's development computer and at `~/code/lp-ranger/github-repo/lp-ranger/`
on his staging computer. Read them, and never change anything in LP Ranger.

The repo's programs run on Node, the program that runs JavaScript outside a
browser; npm, Node's package manager, installs their packages and runs the
commands `package.json` names; git, the version-control program, keeps the
repo's history, on GitHub, the website that hosts it. Everything in the repo
is written for Node, the owner's rule: no tool, script or one-off helper in
another language.

Work in this repo, never in a copy of it. Code written to check something goes
into the tests, so that later sessions reuse it instead of writing it again.

**Never show any character of an api key once it is entered**: not in a
reply, a log line, an error message, a test's output, or a listing.

## The tools

The repo has three tools for the languages J. R. R. Tolkien invented,
which work in two of his Elvish ones, Sindarin and Quenya, and take the
language with `--language`. `tlst-eldamo-lookup` finds words, and prints the
grammar articles, in the data file of Eldamo, a lexicon of Tolkien's
languages; `tlst-text-sounds` gives a text as its sounds; and
`tlst-spoken-reading` speaks a text with a neural voice. Each is a command
line, declared with commander, the package that reads a command line's
options, beside the module that does its work, which the tests run
directly. A fourth command line, `tlst-install`, installs what the tools
need beside the package, asking y or n before each part and running the
system's package manager in the terminal (the owner's choices): the
outside sources two of them read, which it fetches with
`lib/fetch-outside-sources.js` ([Outside sources](#outside-sources)),
and the programs the reading runs. It is declared with commander in its
module, `lib/install.js`, which its start file runs, so that its tests
run the whole command with stand-ins for Node's fetch and for the
programs it runs ([The Installer](docs/architecture.md#the-installer));
a global install of the package that runs its install script ends
with the message that names it
([Its Dependencies](docs/publishing-to-npm.md#its-dependencies)); and
`docs/install-manually.md` gives its steps by hand, for a computer where
it does not work (the owner's rule). A fifth, `tlst-listening-page`,
builds a web page that plays a reading, in a folder for the caption's
project to copy into its repo and publish: it publishes nothing itself.
A sixth, `tlst-tolkien-language-and-speech-tools`, prints the README, the
User Manual, with `--print-readme`, an option no other command line
takes, and its `--help` lists every command of the package, says how to
read the README on the user's own computer, and gives the addresses on
GitHub of the README and of `docs/` (the owner's rules). One package
holds all six, the top `package.json`.

## Where things are

The programs a reader runs from a terminal are in `bin/`. Those only an
end user normally runs are in `bin/end-user/`, the owner's rule: the three
tools, the installer, the builder of a listening page and the command
that prints the README. Any other
program goes
anywhere under `bin/` but there, as `bin/after-install.js`, which npm
runs after it installs the package, does. Each tool's module is in `lib/`, under
its command's name without `tlst-`, but for the sounds tool, whose modules
are below; `lib/outside-sources.js` holds the pins of the
outside sources, and `lib/home-folders.js` gives the two folders of the
owner's home that hold his settings and the outside sources. A language's rules of spelling and sound are a module
of the language's name, `lib/sindarin-sounds.js` and
`lib/quenya-sounds.js`, over `lib/spelling-sounds.js`, which holds what
they share, and `lib/language-sounds.js` names them by language. The two
worked examples, each the caption of a README banner with its record and
its reading, are in `assets/sindarin/` and `assets/quenya/`, and the
listening page that the builder writes each caption's words into is in
`assets/listening-page/`.

## Settings

No setting's default is written in a tool's code, the owner's rule. The
reading's figures, its speaker, pace, pauses and rise, are in a JSON file
the reading tool is handed with `--figures`, or, with none, in the
language's `reading` in the settings (below). `readFigures` checks the file
against its JSON Schema, `FIGURES_SCHEMA` in `lib/spoken-reading.js`, a
description in JSON of the keys the file may hold and the kind of value
each takes, with the repo's reader of settings files
(`lib/settings-file.js`) and its kinds of value (`lib/settings-schema.js`),
a copy of crypto-price-fetchers' shared reader cut to what the tools use,
which the package ships so that installing it installs none of that
library's own dependencies (the owner's ruling;
[Its Dependencies](docs/publishing-to-npm.md#its-dependencies)), as LP
Ranger checks its settings: Ajv, an npm package that checks JSON against a schema, on draft
2020-12, strict. A file that is not JSON, a key the schema does not name,
a value of the wrong kind, or a figure left out stops the run, with every
problem listed, one line each; a value is refused, never corrected. A
schema names only the keys its tool reads; a key is added to one with the
owner's go-ahead.

The words of a listening page that are the page's own, such as its
heading, are in a JSON file the page builder is handed with `--page`,
which `readPageWords` checks the same way, against `PAGE_SCHEMA` in
`lib/listening-page.js`.

The languages the tools work in are settings too, with the language a
tool works in when `--language` is left out, the owner's rule: no
language is written in a tool's code but in the rules that are that
language's own. `config-example.json`, at the repo's top folder, holds
them as the shipped defaults, which must hold every setting, and the
user's `config.json`, in the folder of the user's settings in the user's
home, the owner's on his computers, is laid over them: no tool writes in its own folder, which npm empties at
each update of the package. `lib/languages.js`
reads the two, with the shared reader's functions for a tool's shipped
defaults and its owner's settings, and holds each to `SETTINGS_SCHEMA`
([The Languages](docs/architecture.md#the-languages)). Git keeps
`config-example.json` and never ignores it, and ignores `config.json`,
which is the owner's: crypto-price-fetchers' `configExampleProblems`, in
`test/repo-checks.test.js`, holds the repo to that. No test reads the
owner's `config.json`: a test that runs a command line hands it one of
its own through crypto-price-fetchers' preload of stand-in settings
(`test/helpers/own-settings.js`).

## Outside sources

The repo copies nothing that others hold rights in, the owner's rule: no
lexicon, no book and no voice. `assets/sindarin/MANIFEST.md` names each
outside source with its version, its rights and its address, and
`assets/quenya/MANIFEST.md` those that are the Quenya example's own.

Those a tool reads, Eldamo's data file and, for each language that has a
reading, a voice with its settings, are
fetched by `tlst-install` into `outside-sources/` in the folder of
the user's data in the user's home, the owner's choice over keeping copies. Each file is taken
at one commit of the repository that publishes it, never at a branch, and
is refused unless its SHA-256 is the one `lib/outside-sources.js` pins:
that module is the one home of each file's address, size and SHA-256
([The Outside Sources](docs/architecture.md#the-outside-sources)). A new
version is taken by changing together the pins, the manifests and the
`curl` lines of `docs/install-manually.md`, which tests hold to each
other. A tool takes its file from that folder unless
an option names another.

## Tolkien's names

A name or a word of Tolkien's is written with the accents and other marks
that any of his works gives it, the owner's rule: Thrór, as Appendix A of
*The Lord of the Rings* spells the name, though *The Hobbit* prints it
without its accent.

## Keys

The tools send no api key today. Should they come to, the key is kept as
the key store of crypto-price-fetchers, the owner's repo of code his
projects share, which this repo installs (below), keeps keys
(`crypto-price-fetchers/api-key-store`). A key is never a setting in a
file git keeps, nor a command-line argument.

## crypto-price-fetchers

The top `package.json` installs crypto-price-fetchers from npm as a
development package, by a range of its versions; `package-lock.json` keeps the version installed,
and `npm install crypto-price-fetchers@latest` takes a newer one. No
dependency comes from git or a url, which npm 12 refuses (the owner's
rule), and `test/dependencies.test.js` holds the repo to that. The tools import nothing from it (the owner's ruling): the helpers they
use, for a closed pipe, for the check of a settings file against its
schema, for a time limit on a download and for the message of what was
thrown, are copies in `lib/`, so installing the package installs none of
crypto-price-fetchers' own dependencies, and `test/npm-package.test.js`
holds the code the package ships to importing only its dependencies. The
tests use its checks of each command line's help and of the repo's
tracked files (`test/repo-checks.test.js`), and the lint its runners of
actionlint and zizmor.

## Docs

`docs/architecture.md` says how the tools work, `docs/engineering.md`
covers the files, the gates, the tests and CI (the gates, run by GitHub
Actions on each pull request and each push to `main`),
`docs/project-commands.md` lists every command, those npm runs and those
run with `node`, as LP Ranger's `docs/` does,
`docs/install-manually.md` gives the steps that install by hand what
`tlst-install` installs, `docs/publishing-to-npm.md` says how the repo is
published on npm, and
`docs/glossary.md` introduces the tools and terms that doc and the
gates' checks name. The docs on the languages
themselves are in `docs/language/`, the owner's place for them:
`translating.md` is the home of how a text is put into Sindarin,
`pronouncing.md` of its sounds and its recording, `banner-caption.md` of
the Sindarin worked example, and `quenya.md` of what is Quenya's own: its
sounds, its voice and its worked example. A change keeps them true.

Every doc passes the owner's documentation audit: it tells no story of an
old bug, leads every topic and sub-topic with the context it needs,
introduces each tool once, keeps each fact in one home, explains with
facts rather than adjectives, and leaves out no step in the logic of an
explanation.

A tool is anything a reader runs or a program uses: an `npm run` command, a
bin, a script, a package or an outside service. Its introduction starts
from the big picture, gives a few words of context or a scenario where the
tool is used, says which codebase it comes from, and says what it does in
precise words. A basic tool or term, such as git, npm, Node or an outside
service, is introduced only in `docs/glossary.md`, and a part of this repo
in its home doc. A command line's help, or a help page a user sees alone,
introduces what its reader needs in a few words.

Each fact lives in one text, its home, and the other texts link to its
heading. The docs above are the homes of what they cover. The README is
the home of a user's steps, but for those that install by hand what
`tlst-install` installs, whose home is `docs/install-manually.md`;
`docs/glossary.md`, of tools and terms; and a
topic's own doc, where the repo has one, of that topic. This file is the
home of rules, with links to the docs that hold their facts, and states no
fact a doc holds.

An audit, one round of checking the repo's texts against the documentation
audit, is led by the code. It looks first for code bugs, each of which
gets a known-bug test ([Known bugs](#known-bugs)). It reports a text only
for a wrong fact, a missing turning point (a condition that changes the
outcome), or a passage that would mislead. It leaves wording alone unless
the owner asks for an English audit.

The fresh-reader loop is for big rewrites. In it, fresh readers, agents
that know nothing of the repo but their brief, check a text one after
another until one reports no significant issue. The loop checks a new doc,
a rewrite of a whole section or more, or an audit report that rewrites
text at that scale. A report of code fixes with tests, and of short
corrections of facts, skips it: the editor, whoever runs the audit, checks
each finding, makes the fixes with their tests, and runs the gate,
`npm run check`.

crypto-price-fetchers' `docs/claude/CLAUDE-DOC-AUDIT.md`
([on GitHub](https://github.com/nottoseethesun/crypto-price-fetchers/blob/main/docs/claude/CLAUDE-DOC-AUDIT.md))
gives the audit in full: each rule with examples, how to check a doc
and its JSDoc against the code, how to write a fix, and the fresh-reader
loop with its briefs.

## Command lines

Every command line in this repo answers `--help`, and `-h`, with all it
takes and how to use it: each option and argument with what it does, then
examples of its common uses, each a full command and what it does, and its
exit codes. An npm target that runs one passes the flag through, as
`npm run <target> -- --help`. Each is declared with commander, the package
that parses command lines, so the options its help lists come from the
declaration the program parses; the examples and exit codes go in the
help's closing text (`addHelpText("after", …)`). Each option's value is
checked as commander parses it, with `InvalidArgumentError` or with the
choices commander is given, so a mistake names its option or argument
before any file is read. Each entry point calls
`endQuietlyWhenOutputCloses` (`lib/closed-output.js`)
before it starts, so a command line whose output is piped into a program
that stops reading, such as `head`, ends with its exit code and no stack
trace; the help test checks it of each command line.
`docs/project-commands.md` lists every npm target, including those that
run other tools, such as `lint` and `check`, and every command line run
with `node`, each with its flags and an example.

## Gates and CI

`npm run check` is the one gate, LP Ranger's: the lint (ESLint, which checks
JavaScript against rules, here LP Ranger's and crypto-price-fetchers'
`no-or-default`, which refuses a default made with `||`; markdownlint, which checks the
form of Markdown files; Prettier, which formats code; actionlint, which
checks the GitHub Actions workflow files, run from its official release by
crypto-price-fetchers' bin `run-actionlint`, which refuses an archive whose
SHA-256 differs from the one it pins; zizmor, which checks the workflows
for security problems and fails on a finding of high severity, run from its
official release by crypto-price-fetchers' bin `run-zizmor`, which refuses
an archive the same way; and knip, which finds files nothing uses), the tests with at least 80% of lines covered and a minute's time limit on each (`--test-timeout=60000`) but the LXD test's, which gives its own, and the security
audits (npm audit, npm's check of the installed packages against known
vulnerabilities, with `run-actionlint --check` and `run-zizmor --check`,
which check every archive of those releases; the security lint in `eslint-security.config.js` with
crypto-price-fetchers' `no-secret-logging`, a rule that refuses printing a
name that may hold a secret; and secretlint, which looks for keys and
credentials in files). It must pass before a commit and a push; husky, the
package that runs scripts at git's hooks, runs `npm run lint` before each
commit. CI runs `npm run check` on both supported versions of Node
(below), in `ci.yml`, each run stopped at 20 minutes (`timeout-minutes`),
and each audit as a job of its own (`security-audit.yml`). A third
workflow, `pages.yml`, builds the repo's site on GitHub Pages, the
listening page of the README's caption, on each pull request, and
publishes it on each push to `main`, and a fourth, `publish.yml`, stages
a version on npm when the owner publishes a release; neither is a
required check. Each job that runs npm installs npm 12 first, the major
version `NPM_VERSION` names in its workflow. `main` is
protected: those five checks must pass on a pull request, never squashed,
and no branch is deleted. LP Ranger's eight steps in
`docs/claude/CLAUDE-CI.md` take a change to `main`.

## Supported versions of Node

The repo supports two major versions of Node: the newest LTS (long-term
support) version, today 26, and the version two majors before it, today 24.
Every tool, every test and every npm command, each a target `package.json`
names (`docs/project-commands.md` lists them), runs on both. `engines` in
`package.json` names only the oldest supported major as a minimum, `>=24`,
raised to a minor version, such as `>=24.15`, only when the code needs what
that version added; no file pins or requires one exact version of Node.

CI runs the gate on each, as two checks named for their roles, never for
their versions: `check-latest-nodejs-lts` and
`check-oldest-nodejs-supported`, in `ci.yml`. Moving to newer versions
changes the two `node-version` values there, `NODE_VERSION` in
`security-audit.yml` and in `publish.yml`, `engines` and the docs, but never a check's or a
file's name, so `main`'s required checks stay as they are.

## Publishing to npm

The repo is published on npm as `tolkien-language-and-speech-tools`,
whose commands are its six command lines, and whose exports are the
modules a program imports. `docs/publishing-to-npm.md` is the home of
every rule of the package, and of the guidelines the owner's other repos
are to take up: the package ships what `files` names alone; a program
imports only the modules `exports` names, which the README's examples
use, and a test runs them; no dependency comes from git or a url; each
install script is allowed or refused in `allowScripts`; no tool writes in
its own folder; and every version after the first reaches npm only from
`publish.yml`, staged, once the owner approves it with his second factor.
The first, which npm needs before it can trust the workflow, is staged
from his computer.

## Tests

The tests are in `test/`, on Node's own test runner, and all but one ask
nothing outside the computer. The one is the system test of the package,
`test/lxd-package.test.js`, which installs it in a fresh Ubuntu, in a
container of LXD, and so takes what a fresh install takes from outside
the computer; it runs only on Linux where LXD can run a container, prints
a line saying why where it cannot, and alone has time limits longer than
a minute, its own (the owner's go-ahead). For the others: the lookup reads a sample in the form of Eldamo's data file
(`test/fixtures/eldamo-sample.xml`), no test runs espeak-ng, a voice
or ffmpeg, the outside programs a reading needs, and the fetch of the
outside sources is run with a stand-in for Node's fetch, so no test
downloads a file or reads the folder of the outside sources; the
installer is run with stand-ins for the programs it looks at and runs,
so no test runs a package manager. `docs/engineering.md`
lists them.

```bash
npm ci
npm run check
```

## Known bugs

None is known. When one is found, it gets a test in
`test/known-bugs.test.js`, declared with `knownBug`
(`test/helpers/known-bug.js`), so the test passes while the bug is present.
The bug's fix makes its test fail; declare that test with `it` instead, in
the same change, among the tests of the code it is about.
