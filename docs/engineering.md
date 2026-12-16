# tolkien-language-and-speech-tools — Engineering Reference

The files the tools read, the gates every change passes, the tests, and
CI: the same gates, run on each pull request and each push to `main` by
GitHub Actions, the service of GitHub, the website that hosts the repo.
The tools are for Sindarin and Quenya, two Elvish languages of J. R. R.
Tolkien's. For
how they work, see [`docs/architecture.md`](architecture.md); for every
command, those the repo's `package.json` gives npm, the package manager
of Node, the program that runs JavaScript outside a browser, to run and
those run with `node`, see
[`docs/project-commands.md`](project-commands.md).

The repo follows the coding standards of LP Ranger, the owner's bot that
manages his 9mm V3 liquidity positions: its `CLAUDE.md` and
`docs/claude/`, in
[nottoseethesun/lp-ranger](https://github.com/nottoseethesun/lp-ranger).

---

## Table of Contents

- [Quick Start](#quick-start)
- [Files on Disk](#files-on-disk)
- [The Gate: `npm run check`](#the-gate-npm-run-check)
- [Lint](#lint)
- [Tests](#tests)
- [Security Audits](#security-audits)
- [Dead Code Detection](#dead-code-detection)
- [CI and Branch Protection](#ci-and-branch-protection)
- [Known Bugs](#known-bugs)

---

## Quick Start

The repo supports two major versions of Node: the newest LTS (long-term
support) version, today 26, and the version two majors before it, today
24. Every tool, every test and every npm command runs on both, and CI runs
the gate on each (below).

A working copy needs npm 12, on a version of Node it runs on
([Building with npm 12](publishing-to-npm.md#building-with-npm-12)), and
the repo's packages. A working copy is a clone of the repo, which git
makes; from the folder to clone it into:

```bash
git clone https://github.com/nottoseethesun/tolkien-language-and-speech-tools.git
cd tolkien-language-and-speech-tools
npm install --global npm@12   # npm 12, for the Node that runs it, once for each Node
npm ci
npm run check
```

`npm ci` installs crypto-price-fetchers, the owner's repo of code his
projects share, too, as a development package, from npm, at the version `package-lock.json` keeps;
`npm install crypto-price-fetchers@latest` moves it to the newest version
on npm.

---

## Files on Disk

The tools read these files. Git, the version-control program that keeps
the repo's history, keeps those that are the repo's own work. The others
are outside sources, which `tlst-install` fetches into
`outside-sources/` in a folder of the user's home
([The Outside Sources](architecture.md#the-outside-sources)), and the
user's `config.json`, in another
([The Languages](architecture.md#the-languages)). Git ignores an
`outside-sources/` folder and a `config.json` at the repo's top folder,
so neither is committed; Prettier passes over both, and secretlint over
`outside-sources/`, which `.secretlintignore` names.
[The manifest](../assets/sindarin/MANIFEST.md#outside-sources) gives the
version and the rights of each source.

| File | In git | What it holds |
| ---- | ------ | ------------- |
| `outside-sources/eldamo-data.xml` | no | The lexicon of Eldamo, which the lookup reads unless `--data-file` names another copy: every entry and every grammar article, in one xml file. |
| `outside-sources/cy_GB-bu_tts-medium.onnx` and `outside-sources/fi_FI-harri-medium.onnx`, each with the file of the same name and `.json` after it | no | The two Piper voices the reading tool speaks with, the first for Sindarin and the second for Quenya, unless `--voice` names another, and each one's settings: its samples a second, the voice of espeak-ng it was trained on, its speakers, and the number of each sound it takes. |
| `lib/outside-sources.js` | yes | The pins of those five files: the address of each at one commit of the repository that publishes it, its size and its SHA-256, which the fetch holds each download to. |
| `config-example.json` | yes | The repo's settings, as shipped: the languages the tools work in, each under its key with its name, its tag, its kind, its stages and, for Sindarin and Quenya, `reading`, the figures of a reading handed no file of them, and `language`, the key of the one a tool works in when `--language` is left out ([The Languages](architecture.md#the-languages)). It must hold every setting. `lib/languages.js` checks it against `SETTINGS_SCHEMA`: a setting left out, a key that is no setting or a value of the wrong kind stops the run, with every problem listed, and so does, once the schema finds none, a `language` that names no language defined. |
| `config.json` | no | The user's settings, in a folder of the user's home ([The Languages](architecture.md#the-languages)), laid over the shipped ones: a `language` in place of the shipped one, and languages added to the shipped ones. It may be missing, and is held to the same schema. |
| `assets/sindarin/caption.reading.json`, `assets/quenya/caption.reading.json` | yes | The figures of each worked example's reading, which the reading tool takes with `--figures`: the speaker, or `null` for a voice of one speaker, pace, pauses, loudness, rise, and the form of the MP3 file. `readFigures` checks the file against `FIGURES_SCHEMA` in `lib/spoken-reading.js`: a figure left out, a key that is no figure or a value of the wrong kind stops the run, with every problem listed. |
| `assets/sindarin/caption.gloss.json`, `assets/quenya/caption.gloss.json` | yes | Each worked example's sentences, under its language's key, which the reading tool takes with `--gloss` and speaks, and from which, with the English each renders, the page builder takes the caption. |
| `assets/sindarin/caption.names.json`, `assets/quenya/caption.names.json` | yes | The words of each worked example that are not spelt by its language's rules, each with its sounds, which the sounds tool and the reading tool take with `--exceptions`. |
| `assets/sindarin/caption.page.json`, `assets/quenya/caption.page.json` | yes | The words of each worked example's listening page that are not the caption's, which the page builder takes with `--page`: the project and its address, the heading, the introduction, the note on the voice, the voice's name, address and credit, the words that introduce the caption in its language, and the name the reading takes beside the page. `readPageWords` checks the file against `PAGE_SCHEMA` in `lib/listening-page.js`: a word left out, a key that is none of them or a value of the wrong kind stops the build, with every problem listed. |
| `assets/listening-page/index.html` | yes | The listening page, with a name between `{{` and `}}` where each caption's own value goes, which the page builder fills in ([The Listening Page](architecture.md#the-listening-page)). |

---

## The Gate: `npm run check`

One command runs every check a change must pass before a commit and a
push: the lint, the tests with their coverage, and the security audits,
in that order, stopping at the first that fails. CI runs the same command.

---

## Lint

`npm run lint` checks the form of every file a tool can check, and husky,
the package that runs scripts at git's hooks, runs it before each commit.
It runs six tools in turn:

- ESLint, which checks JavaScript against rules, here LP Ranger's: no
  function above cyclomatic complexity 17, no file above 500 lines of
  code, no line above 80 characters but strings, template literals,
  regular expressions, urls and comments, `===` always, no unused name,
  and no default made with `||` (`no-or-default`, crypto-price-fetchers'
  rule).
- markdownlint, which checks the form of Markdown files: among its
  rules, no HTML in Markdown, and a top-level heading on the first line.
- Prettier, which formats code, in check mode, over every JavaScript,
  JSON and YAML file.
- actionlint, which checks the GitHub Actions workflow files, run from
  its official release by crypto-price-fetchers' bin `run-actionlint`,
  which refuses an archive whose SHA-256 differs from the one it pins.
- zizmor, which checks the workflows for security problems
  ([the glossary](glossary.md#programs-and-services)), run from its
  official release by crypto-price-fetchers' bin `run-zizmor`, which
  refuses an archive whose SHA-256 differs from the one it pins, on the
  repo's top folder with `--min-severity high`, so a finding of high
  severity fails the lint, and with `--offline`, so it asks GitHub
  nothing and leaves out the audits that would ask, impostor-commit, which
  checks that a pinned commit is one of its action's repository's, among
  them.
- knip, which finds files nothing uses
  ([Dead Code Detection](#dead-code-detection)).

---

## Tests

The tests are in `test/`, on Node's test runner. They ask nothing outside
the computer, and rely on no outside source or program: not Eldamo's data
file, a voice, espeak-ng or ffmpeg. The fetch of the outside sources is
run with a stand-in for Node's fetch, so no test downloads a file, and no
test reads the folder of the outside sources. The installer is run with
stand-ins for the programs it looks at and runs, so no test runs a
package manager.

One test is the exception: `lxd-package.test.js`, the system test of the
package. In a new container of LXD
([the glossary](glossary.md#programs-and-services)), a fresh Ubuntu, it
installs Node and npm 12, runs the gate in a copy of the repo, installs the
archive `npm pack` makes as the computer's commands and as another
project's dependency, and runs the commands there; then it deletes the
container. So it takes from outside the computer what a fresh install
and the gate take: Ubuntu's image, Node from nodejs.org unless nvm has
downloaded it, the packages from npm's registry, the outside sources,
171 megabytes, from GitHub and Hugging Face, packages from Ubuntu's
archive, espeak-ng and ffmpeg among them, and the releases of actionlint
and zizmor from GitHub. It runs only where LXD can run a
container, on Linux, for a user LXD lets run one. Elsewhere, as on macOS,
on Windows, and on CI's computers, where no LXD is set up, it prints a line
that says why it does not run, and is skipped; in the container's own copy
of the repo it is skipped the same way.

| Test | What it covers |
| ---- | -------------- |
| `languages.test.js` | The repo's settings: Sindarin and Quenya, each with its three stages and the figures of its reading, in the shipped defaults, and Sindarin the language a tool works in when none is named; shipped defaults that leave a setting out, or name a language they do not define, refused; an owner's `config.json` laid over them, its languages added to the shipped ones or replacing one whole, and its `language` taken, and a missing one giving the shipped; a `config.json` with a key that is no setting, a key or a value of the wrong form, a language that lacks a part, a reading that lacks a figure or has one of the wrong kind or one that is no figure, or a `language` no file defines, refused with every problem listed; the shipped settings standing in for a command line whose `config.json` is refused; and a language given with its key, and listed for a help. |
| `eldamo-lookup.test.js` | The lookup: the entries read from a sample in the form of Eldamo's data file, those of the stages asked for alone, in the order asked for, which for Sindarin are three, each with its sources, attested forms, notes, mark and the word Eldamo recommends instead; xml with a tag or a comment that never ends refused; a gloss found by a whole word and an Elvish form found whole, or either in part when asked; names and grammar articles left out of a listing; an entry's line; the grammar articles and the counts under each mark; and the command line, run on the sample with `--data-file`, its listings, the language `--language` names, an owner's among them, a language the settings do not define refused, a `config.json` its check refuses stopping a run but not `--help`, and its exit code of 1 when nothing is found, for terms that do not fit the command and for a data file that is not there, which names the command that fetches it. |
| `sindarin-sounds.test.js` | Sindarin's rules of sounds, and the sounds tool's command line: a word's sounds by the rules of `docs/language/pronouncing.md`, its consonants, its stress by the weight of its syllables, its diphthongs, the short words with no stress and the apostrophe of a lost g, in IPA and in the codes of espeak-ng's Welsh voice; a word the exceptions list given the sounds listed for it, and one with a letter the rules do not cover refused; a text's punctuation kept; the worked example's sentences giving `assets/sindarin/caption.ipa.txt` as the repo keeps it; and the command line, its three forms, a text in the language `--language` names, and its refusals, a language with no rules among them, each with exit code 1. |
| `quenya-sounds.test.js` | Quenya's rules of sounds, held to `docs/language/quenya.md`: its consonants, among them the pairs that spell one sound and those the rules read as two; its long vowels, its six diphthongs and the vowels a diaeresis marks; its stress, with a consonant before `y` or `w` counted as two; the short words with no stress; a word with a letter the rules do not cover refused; the codes of espeak-ng's Finnish voice, with a held consonant and the sounds Finnish has not; a text's punctuation kept; and the languages that have rules of sounds, with a language that has none named. |
| `spoken-reading.test.js` | The reading tool: the steps of `lib/spoken-reading.js` that need no outside program, the runs of words a sentence is spoken in, without what stands in brackets, the sounds in the forms a voice was trained on, a gloss's sentences in the reading's language, a reading's speaker among a voice's, or none for a voice of one, and a voice that does not fit the reading refused, the numbers a voice takes for its sounds, a WAV file written and read back, the pitch of a tone found and none in silence, the rise of the pitch at the voice's high points alone, and the commands for ffmpeg's rubberband filter; the figures of each worked example's reading read, and a file that leaves a figure out, has one of the wrong kind or has a key that is no figure, refused; the figures of the file a reading is handed, else those the settings give its language, refused, naming `--figures`, when they give none; `makeReading`, called directly, refusing a call that leaves out a file or a program it needs, both a gloss and a text, neither, a text with no letter, and a voice trained on another voice of espeak-ng's, and then running the espeak-ng it is given, named when it cannot be run, with nothing written, a text spoken by the settings' figures among the calls; and `playReading`, run with a stand-in for ffplay, its options and the reading's full path, and refused when ffplay prints an error though it ends with exit code 0, ends with another exit code or cannot be run. |
| `spoken-reading-command-line.test.js` | The reading tool's command line, run from the repo's top folder with an owner's `config.json` of the test's own: ending with exit code 1, naming the command that fetches a voice, for a voice that is not there and for one with no settings file beside it, and for a gloss in another language than the one named and a language with no rules of sounds, before it runs an outside program, and, before it reads a file, for neither `--gloss` nor `--text`, both, a `--text` with no letter and neither `--out` nor `--play`; a reading of `--text` taking the settings' figures, and refused when they give the language none; the temp folder of a reading that is played and not kept removed when the reading fails; and the README's step 4, one command, `FRIEND_SPOKEN`. |
| `fetch-outside-sources.test.js` | The fetch of the outside sources, `fetchOutsideSources`, run with a stand-in fetch, stand-in files and a temp folder: each file fetched into a folder the fetch makes, checked against its SHA-256 and kept, and kept as it is by a later run, which asks for nothing; a kept file that has changed fetched again; a download whose SHA-256 or size is not the one written for it refused, with nothing of it kept, the other files fetched and not every file said to be there; a failed download named by its address, and one not complete in time by its service. The pins of `lib/outside-sources.js`: the lexicon and, for Sindarin and for Quenya, a voice with its settings, each file at one commit of the repository that publishes it, with its size and its SHA-256, kept in `outside-sources/` in the folder of the owner's data, apart from the repo, and named in the manifests with the lexicon's version and each large file's size; and the voice of each language that has a reading. The steps of `docs/install-manually.md` that download each pinned file from its pinned address, under its name. And a tool's refusal of an outside file that is not there, with the command that fetches it. |
| `install.test.js` | The installer, `lib/install.js`, its command line run with stand-ins for the terminal, for the programs it looks at and runs, and for Node's fetch: its questions, a line of the terminal's input each, y or yes in either case yes and any other answer or the input's end no, the input read only while a question waits; nothing asked or installed when every part is there; the outside files that are missing fetched, and those alone, once the answer is yes, and none when it is no; espeak-ng and ffmpeg, an ffmpeg without the rubberband filter counted as missing, installed with apt's two commands on Linux and Homebrew's two on macOS, each in turn, even after one that fails, which is named, and Chocolatey's on Windows only as administrator; no program installed, and what to do said, where the package manager is missing or on a system it does not cover; the check that ends the run, with what to do when a program installed just now is not found, and, when every part is there, the command to try the tools with, which the README's step 3 runs; its help, with the folder and the system's commands; the commands those of `docs/install-manually.md`; and the address on GitHub of that doc, which a run with a part missing ends with. |
| `install-programs.test.js` | The functions with which the installer looks at and runs a program, run on Node itself: what a program prints kept, no exit code for a program that is not there, and what went wrong said, an exit code other than 0, a signal or a program that is not there. |
| `listening-page.test.js` | The builder of a listening page: a page's values written in place of their names, as HTML text, and a page that asks for a value it is not given, or has no place for one, refused; the worked example's page file and gloss read, and a page file that leaves a word out, has one of the wrong kind or has a key that is none of them, and a gloss with no sentences or a sentence without its English, refused; a gloss with no sentence in the language asked for refused; the worked example's page built in a temp folder, with its reading under the name the page file gives it, one player with its controls and no script, the page file's words and the caption shown, the voice the repo pins credited and the repo named; the voice its page file names credited, which for the Sindarin example is the one the repo pins; a page in another language, with that language's name, tag and sentences and no word of Sindarin's; a build over an earlier build; a folder that holds another file, and a reading that is not there, refused with nothing written; and the command line, the files it prints, the language `--language` names and its refusals, each with exit code 1. |
| `tlst-tolkien-language-and-speech-tools.test.js` | The command named for the package: `--print-readme` printing the README that ships with it, run from any folder; its help listing every command the bin field of `package.json` names, saying how to read the User Manual, the README, on this computer, a screen at a time on Linux and macOS and on Windows, and naming its file, and giving the addresses on GitHub of the README and of `docs/`, in the repository `package.json` names; its help when the option is left out; and exit code 1 at an option it does not take. |
| `caption-example.test.js` | Each worked example, in `assets/sindarin/` and in `assets/quenya/`: the record of its words holds each word of the gloss's sentences, outside their brackets, and no other; each sentence has its literal reading and the English it renders; its file of names gives the sounds of words its sentences have; and the reading is an audio file. |
| `readme-banner-caption.test.js` | The README's banner: its picture a JPEG file the repo keeps in `assets/images/`; the caption beneath it, in English and then in Quenya, the picture's alt text, word for word, with a link given as its words, so that a reader who cannot see the picture is told what one who can is told; the caption's two references kept in both languages, the text's place in *The History of Middle-earth* and the site, as a link; the caption that of the Quenya worked example, its English and, after the page file's words that introduce it, its Quenya; the link beneath it, in the words of the page's heading, opening the repo's site on GitHub Pages; and that site, built from the example's files, showing the same caption and playing the example's reading. |
| `command-line-help.test.js` | Every command line's help, `--help` and `-h`, and its help into a pipe closed before it is written, which must end with exit code 0 and nothing on stderr: the three tools', those of the installer of what the tools need beside the package, of the builder of a listening page, of the command that prints the README and of the script npm runs after it installs the package, and those of the bins of crypto-price-fetchers the npm targets run, `run-actionlint` and `run-zizmor`, each with its options, examples and exit codes, by crypto-price-fetchers' checks (`crypto-price-fetchers/lib/command-line-help`); that its list holds every command line the repo runs; that each example in the help of the repo's own command lines gives every option its command requires; and that each of them that takes a fixed number of arguments refuses one more, with exit code 1, before it reads a file or runs a program. |
| `repo-checks.test.js` | The repo's tracked files, by crypto-price-fetchers' checks (`crypto-price-fetchers/lib/repo-checks`): every EVM address in EIP-55's form, of which the repo has none, every npm target named in `docs/project-commands.md`, every test file and helper named in this doc or `CLAUDE.md`, every link in a doc pointing at a file, folder or heading the repo keeps, and every path in a code span that starts at the doc's own folder, at a file or folder it keeps, and no committed `config.json`. |
| `home-folders.test.js` | The two folders of the user's home that hold the user's settings and data, the outside sources among it: `~/.config` and `~/.local/share`, each with a folder of the repo's name, or the folders `$XDG_CONFIG_HOME` and `$XDG_DATA_HOME` name, when each is an absolute path. |
| `closed-output.test.js` | `lib/closed-output.js`: a command line that calls it, whose output's reader closes the pipe, ending with exit code 0 and nothing on stderr, or with the exit code it had set. |
| `http-url.test.js` | `lib/http-url.js`: an http or https url taken, with a port, a path or a query, and a url of another scheme, text that is no url and what is no text refused. |
| `message-of.test.js` | `lib/message-of.js`: an error's message, one from another context, any object's message held as text, and a thrown value that holds none, as text. |
| `settings-schema.test.js` | `lib/settings-schema.js`: one check compiled for each schema, by Ajv's strict rules; each kind of value; and the problems of a file, every one at once, in its kind's words: a value at fault, by its path, a key not named, a key missing, a choice no shape fits, a key its `propertyNames` refuses, a key another needs, and a value whose schema is `writeOnly`, unquoted. |
| `settings-file.test.js` | `lib/settings-file.js`, on files the test writes in a temp folder: a file's JSON object; no settings for a missing file unless it is required; a file that is not JSON or holds no object refused by name; every problem the schema finds listed; shipped defaults held to every setting and every field of a group; the user's file missing or refused; and the user's settings laid over the shipped. |
| `time-limited-fetch.test.js` | `lib/time-limited-fetch.js`, against a server on the computer itself: an answer read in full; a server that gives no answer, or stops partway, named with the limit; the caller's own signal aborting the request; an answer with no body; and a limit that is no whole number of milliseconds refused. |
| `npm-package.test.js` | The package on npm: no `private` field, its name and its repository; the six command lines as its commands, each its start file, executable, whose first line names Node; its exports, the seven modules of `lib/` a program imports, each by its own name, and `package.json`, from the files it ships, the package's name importing the repo's own module; and what `npm pack --dry-run` lists, which holds the commands, the script npm runs after it installs the package, every module, the shipped defaults and the listening page, and none of the tests, the docs, the workflows or the worked examples; and the code it ships importing no package but its dependencies. |
| `after-install.test.js` | The message the package's install ends with, written to a file in place of the terminal: written at a global install, left out at any other and when there is no terminal, with nothing thrown; `/dev/tty`, or the console on Windows, as the terminal; its words, which name `tlst-install`, a command of the package; and `bin/after-install.js`, the package's `postinstall`, a file it ships, ending with exit code 0 and printing nothing at an install that is not global. |
| `readme-examples.test.js` | The README's examples of the package's use from a program, in its Run Programmatically: one for each use, each importing the package by its name and nothing but Node's own modules beside it, only modules its exports name, and only names those modules export; and, each run as a project that installed the package runs it, from a temp folder whose `node_modules` holds the repo under the package's name, with an owner's `config.json` of the test's own, a text's sounds printed, the sample of Eldamo's file looked up where the fetch keeps the lexicon, and the Sindarin worked example's listening page built. The example that speaks a gloss runs espeak-ng, a voice and ffmpeg, so only its imports are checked. |
| `lxd-package.test.js` | The system test of the package, where LXD can run a container: in a fresh Ubuntu, with npm 12, the gate passing in a copy of the repo after `npm ci`; the package's archive installed as the computer's commands by the README's step 2, which give a text's sounds, read an owner's `config.json` and the sample of Eldamo's file, name the folder of the outside sources in the user's home and apt's commands that install espeak-ng and ffmpeg, build a listening page, and, once `tlst-install`, answered y twice, has fetched the outside sources and installed espeak-ng and ffmpeg with apt and ended with the command to try the tools with, look "friend" up in the fetched lexicon with that command, as step 3 does, speak mellon and play it, as step 4 does, on the dummy sound device of SDL, the library ffplay plays through, since the container has none, and speak the Sindarin worked example, writing nothing in their own folder; and the archive installed as another project's dependency, every package from npm's registry, its commands, the README's example of a text's sounds, which imports its modules by the package's name, and the voice's library running there. |
| `dependencies.test.js` | crypto-price-fetchers installed from npm as a development package alone, by a range of its versions from 2.2.0; every dependency, and every package the lockfile holds, from npm's registry, none from git or a url; `allowScripts` refusing onnxruntime-node's install script; the three packages the tools run on listed as dependencies, and the repo's licence, the Apache License, version 2.0, named alike in `package.json`, the lockfile, the README and `LICENSE`. |

`test/helpers/` holds three helpers: `known-bug.js`, which declares a
known-bug test; `own-settings.js`, which hands a command line, or an
example of the README's, that a test starts an owner's `config.json` of
the test's own, through crypto-price-fetchers' preload of stand-in
settings, so that no test reads the owner's; and `readme-examples.js`,
which gives the code of each of the README's examples of the package's
use from a program, by its heading. The system test of the
package runs its container with crypto-price-fetchers' helpers for one
(`crypto-price-fetchers/lib/lxd-system-test`). `test/fixtures/eldamo-sample.xml` is the sample the
lookup's tests read: a few entries in the form of Eldamo's file, written
for this repo.

`npm run test:coverage` fails below 80% of lines covered. Code written to
check something goes into the tests, so it is kept and run again rather
than written again. The parts of `makeReading`, in
`lib/spoken-reading.js`, that run espeak-ng, a voice and ffmpeg are not
covered, since no test relies on those being installed.

`npm test` and `npm run test:coverage` pass `--test-timeout=60000` to
Node's test runner, so a test or hook still running after a minute fails,
by name, and the rest of its file runs. The system test of the package
gives its hook and its tests limits of their own, of 15 to 30 minutes for
each step, since a fresh install takes minutes; no other test does.

---

## Security Audits

`npm run check` ends with three audits, each also a job of its own in CI:

- `npm run audit:deps`: npm audit, npm's check of the installed packages
  against known vulnerabilities, for those the tools run on, failing on
  one of high severity; then `run-actionlint --check` and
  `run-zizmor --check`, which check every archive of actionlint's release
  and of zizmor's against the SHA-256 crypto-price-fetchers pins.
- `npm run audit:security`: the security lint in
  `eslint-security.config.js`, eslint-plugin-security's rules for code
  patterns open to attack, with crypto-price-fetchers' `no-secret-logging`,
  a rule that refuses printing a name that may hold a secret.
- `npm run audit:secrets`: secretlint, which looks for keys and
  credentials in every file.

---

## Dead Code Detection

A file nothing in the repo uses is dead code. knip finds such a file: it
follows the imports from each entry point, a file that a program or a test
starts from, and reports any file it never reaches. `npm run knip:files`
fails on one, as in LP Ranger. The six command lines are started by their
paths rather than imported, so `knip.json` names them as entry points,
with the security config and the tests; knip finds the script npm runs
after it installs the package in `package.json`'s scripts. Unused exports are not
gated.

---

## CI and Branch Protection

CI is three workflows of GitHub Actions, each run on every pull request
to `main`, every push to `main`, and on request, and each of whose jobs
that runs npm installs npm 12 first
([Building with npm 12](publishing-to-npm.md#building-with-npm-12)).

- `ci.yml` runs `npm run check` on each supported version of Node, as two
  checks named for their roles: `check-latest-nodejs-lts` and
  `check-oldest-nodejs-supported`. Each run is stopped at 20 minutes.
- `security-audit.yml` runs each audit as a job of its own: Dependency
  Audit, Security Lint and Secret Scan.
- `pages.yml` publishes the repo's site on GitHub Pages, the service of
  GitHub that serves a repo's web pages: the listening page of the README
  banner's caption, in Quenya, at
  <https://nottoseethesun.github.io/tolkien-language-and-speech-tools/>.
  Its first job, `build-pages-site`, builds the page with
  `npm run tlst-listening-page` from the files of `assets/quenya/` and uploads
  it, on a pull request too, so that a change which breaks the page is
  found before it is merged. Its second, `deploy-pages-site`, publishes
  the upload, on `main` alone. Two settings of the repo on GitHub go with
  it: Pages takes its site from a workflow, and the environment the
  deploy runs in, `github-pages`, takes a deploy from `main` alone.

A fourth workflow, `publish.yml`, stages a version on npm when the owner
publishes a release on GitHub
([The Workflow That Stages a Version](publishing-to-npm.md#the-workflow-that-stages-a-version));
it is no check of a pull request.

`main` is protected: the five checks of the first two workflows must pass
on a pull request before
it is merged, with a merge commit and never squashed, and no branch is
deleted. LP Ranger's eight steps, in its `docs/claude/CLAUDE-CI.md`, take
a change to `main`.

---

## Known Bugs

None is known. When one is found, it gets a test in
`test/known-bugs.test.js`, declared with `knownBug`
(`test/helpers/known-bug.js`), so the test passes while the bug is
present. The bug's fix makes its test fail; that test is then declared
with `it`, in the same change, among the tests of the code it is about.
