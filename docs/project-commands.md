# tolkien-language-and-speech-tools — Project Commands

Every command of tolkien-language-and-speech-tools, the owner's tools
for Sindarin and Quenya, two Elvish languages of J. R. R. Tolkien's, with
what each does and what to type. The three tools, the installer of what
they need beside the package, the builder of a listening page and the
command that prints the README are the commands of the package npm
installs
([Install](../README.md#install)), run by their names, as
`tlst-text-sounds text.txt`. In a clone of the repo, every command runs
through npm, the package manager of Node, the program that runs
JavaScript outside a browser, from the repo's `package.json`, in the
repo's top folder; those six also run with `node`, at a terminal
([Commands Run Without npm](#commands-run-without-npm)). Three commands
run tools of crypto-price-fetchers, the owner's repo of code his projects
share, which this repo installs from npm: `lint`, which runs its
`run-actionlint`, which runs actionlint, the checker of GitHub Actions
workflow files, and its `run-zizmor`, which runs zizmor, their checker
for security problems, each from its official release; and
`audit:actionlint` and `audit:zizmor`, which check those two releases.

Each command runs on both major versions of Node the repo supports: the
newest LTS (long-term support) version, today 26, and the version two
majors before it, today 24.

Companion to [`docs/engineering.md`](engineering.md), which covers how the
gates work. This file covers how to drive them.

---

## Table of Contents

- [Passing Flags](#passing-flags)
- [The Tools](#the-tools)
- [Developer Tools](#developer-tools)
- [Test](#test)
- [Commands That Are Usually Not Run Alone](#commands-that-are-usually-not-run-alone)
- [Commands Run Without npm](#commands-run-without-npm)
- [See Also](#see-also)

---

## Passing Flags

In a clone of the repo, run with `npm run <name>`; `test` also works
without `run`. Flags go after a `--` separator, which tells npm the rest
belongs to the script:

```sh
npm run tlst-text-sounds -- text.txt --format json
```

A command that runs one of the repo's command lines passes `--help` on to
it, which then lists its options, examples of its common uses and its exit
codes: `npm run tlst-eldamo-lookup -- --help`.

---

## The Tools

The three tools are what the repo is for:
[`docs/language/translating.md`](language/translating.md) uses the lookup, and
[`docs/language/pronouncing.md`](language/pronouncing.md) the other two, for Sindarin;
[`docs/language/quenya.md`](language/quenya.md) uses all three for Quenya.
`tlst-install` is run first, and again after each update of the
package: it installs what the
tools need beside the package, the outside sources that the lookup and
the reading tool read, which it fetches, and the programs the reading
tool runs ([The Installer](architecture.md#the-installer)).
`tlst-listening-page` comes last: it builds a web page that plays a reading,
for the project the caption belongs to
([A Page That Plays the Reading](language/pronouncing.md#a-page-that-plays-the-reading)).
`tlst-tolkien-language-and-speech-tools` prints the README, the User
Manual.
Each command ends with exit code 0 when it has done what was asked, and
with 1 otherwise. Each example below runs a command by its name, as the
installed package gives it; in a clone, the same command runs as
`npm run <name> -- <flags>` ([Passing Flags](#passing-flags)).

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `tlst-install` | `--help` | Installs what the tools need beside the package, asking, y or n, before each part that is missing ([The Installer](architecture.md#the-installer)): Eldamo's lexicon and the voices, which it fetches into `outside-sources/` in a folder of the user's home, each from the commit `lib/outside-sources.js` pins and refused unless its size and its SHA-256 are those written there ([The Outside Sources](architecture.md#the-outside-sources)); and espeak-ng and ffmpeg, with ffmpeg's `rubberband` filter, which it installs with the system's package manager: apt on Linux, Homebrew on macOS and Chocolatey on Windows, in a terminal run as administrator. Then it checks each part, and, when every part is there, gives a command to try the tools with, the lookup of "friend" that the README's step 3 runs. Exit code 1 also says that a part is missing. | `tlst-install` |
| `tlst-eldamo-lookup` | `<command>`, `[terms...]`, `--language <language>`, `--data-file <file>`, `--part`, `--names`, `--notes`, `--help` | Looks the words of one language up in `eldamo-data.xml`, Eldamo's data file: the copy `tlst-install` fetches, or the one `--data-file` names. The language is the one `--language` names by its key, of those the repo's settings define ([The Languages](architecture.md#the-languages)); without the option, it is the one the settings name, Sindarin as shipped. The command is `gloss`, for the words whose English gloss has each term; `word`, for the words whose Elvish form is each term; `grammar`, for the titles of the language's grammar articles, or the one named; or `marks`, for the count of entries under each mark. A term is matched as a whole word, or as part of one with `--part`; `--names` lists names and phrases too; `--notes` shows each entry's sources and notes. Exit code 1 also says that nothing was found. | `tlst-eldamo-lookup gloss moon` |
| `tlst-text-sounds` | `<text-file>`, `--language <language>`, `--format <form>`, `--exceptions <file>`, `--help` | Prints the text of the file, written in one of Tolkien's languages, as its sounds: in the International Phonetic Alphabet, with a dot between syllables and a mark before each stressed one; with `--format espeak`, as the phoneme codes that a voice of espeak-ng, a speech synthesizer, reads; with `--format json`, as one object for each word. `--language` names the text's language as it does for `tlst-eldamo-lookup`; rules of sounds are written for Sindarin, in the codes of espeak-ng's Welsh voice, and for Quenya, in those of its Finnish voice. `--exceptions` names a JSON file of the words not spelt by the language's rules, each with its sounds. | `tlst-text-sounds text.txt --format json` |
| `tlst-spoken-reading` | `--text <words>`, `--gloss <file>`, `--figures <file>`, `--exceptions <file>`, `--out <file>`, `--play`, `--language <language>`, `--voice <file>`, `--espeak-ng <program>`, `--ffmpeg <program>`, `--ffplay <program>`, `--help` | Speaks the sentences of a gloss file, or the words `--text` gives, with a Piper voice, raises the upper part of the voice's pitch range when the figures say so, writes the reading as an MP3 file, and plays it when `--play` asks. It needs `--gloss`, the gloss whose sentences are spoken, or `--text`, words spoken as one sentence, and `--out`, the file to write, `--play`, which plays the reading with ffplay and, without `--out`, keeps no file, or both. `--figures` names the JSON file of the reading's figures, its speaker, pace, pauses and rise; without it, they are those the settings give the language. `--exceptions` names the JSON file of the words not spelt by the language's rules; without it, there are none. `--language` names the sentences' language as it does for `tlst-eldamo-lookup`: Sindarin, or Quenya, the two that have rules of sounds and a voice. `--voice` names the voice's `.onnx` file; without it, the voice is the one `tlst-install` fetches for the language. `--espeak-ng`, `--ffmpeg` and `--ffplay` name those three programs, which must be installed, when they are not on the PATH; when the figures' rise is above 0, ffmpeg must have its `rubberband` filter. | `tlst-spoken-reading --text mellon --play` |
| `tlst-listening-page` | `--page <file>`, `--gloss <file>`, `--reading <file>`, `--out <folder>`, `--language <language>`, `--help` | Builds a listening page, a web page that plays the spoken reading of a caption in one of Tolkien's languages and shows the caption's words, in the folder `--out` names: `index.html`, and a copy of the reading. The first four flags are required: the JSON file of the page's own words, the gloss that holds the caption, the reading, and the folder, which must be new, empty, or hold an earlier build alone. `--language` names the caption's language as it does for `tlst-eldamo-lookup`: the page takes that language's name and tag, and the gloss's sentences under its key. It publishes nothing: the folder is copied into the repo of the caption's project, whose own build of GitHub Pages publishes it. | `tlst-listening-page --page caption.page.json --gloss caption.gloss.json --reading caption.reading.mp3 --out ../listening-page` |
| `tlst-tolkien-language-and-speech-tools` | `--print-readme`, `--help` | Prints the README that ships with the package, the User Manual, in Markdown, for a user who installed the package from npm. Without a flag, it prints its help, which lists the package's six commands, says how to read the README on this computer, a screen at a time, and where its file is, and gives the addresses on GitHub of the README and of `docs/`. | `tlst-tolkien-language-and-speech-tools --print-readme` |

---

## Developer Tools

These commands check or fix the form of the code: `lint` runs the checks,
and `format` and `lint:fix` make the fixes the tools can make.

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `format` | — | The write pass of Prettier, the package that formats code, over every JavaScript, JSON and YAML file. | `npm run format` |
| `knip:files` | — | The dead-code check: fails on any file nothing reaches. `lint` runs it. | `npm run knip:files` |
| `lint` | — | The linters: ESLint, markdownlint, Prettier in check mode, actionlint, zizmor, failing on a finding of high severity, and knip's check for files nothing uses ([Lint](engineering.md#lint)). husky, the package that runs scripts at the hooks of git, the version-control program, runs it before each commit. | `npm run lint` |
| `lint:fix` | — | ESLint and markdownlint with their fixes, then `format`. | `npm run lint:fix` |

---

## Test

The tests run on Node's own test runner, and `check` is the gate that
every change passes before a commit and a push.

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `test` | — | Every test in `test/`, each stopped after a minute, but the LXD system test, which runs only where LXD can run a container and gives its own longer limits ([Tests](engineering.md#tests)). | `npm test` |
| `test:coverage` | — | The tests, failing below 80% of lines covered. | `npm run test:coverage` |
| `check` | — | The gate: `lint`, `test:coverage`, then the three audits ([The Gate](engineering.md#the-gate-npm-run-check)). | `npm run check` |

---

## Commands That Are Usually Not Run Alone

`check`, `lint` and npm itself run these; each can be run alone to see one
check's result.

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `prepare` | — | Sets up husky's hooks. npm runs it after `npm ci` and `npm install`, and before it packs the folder, as `npm stage publish` does. | `npm run prepare` |
| `postinstall` | — | The package's install script, `bin/after-install.js`: npm runs it after `npm ci` and `npm install`, and after it installs the package, which npm 12 does only when the install allows the package's script. At a global install it writes to the terminal that more is left to install, and that `tlst-install` installs it; at any other it writes nothing ([Its Dependencies](publishing-to-npm.md#its-dependencies)). | `npm run postinstall` |
| `format:check` | — | Prettier in check mode: fails on a file it would change. `lint` runs it. | `npm run format:check` |
| `audit:deps` | — | npm audit of the packages the tools run on, failing on a vulnerability of high severity, then `audit:actionlint` and `audit:zizmor`. | `npm run audit:deps` |
| `audit:actionlint` | — | Checks every archive of actionlint's release against the SHA-256 that crypto-price-fetchers pins. | `npm run audit:actionlint` |
| `audit:zizmor` | — | Checks every archive of zizmor's release against the SHA-256 that crypto-price-fetchers pins. | `npm run audit:zizmor` |
| `audit:security` | — | The security lint, ESLint with `eslint-security.config.js`. | `npm run audit:security` |
| `audit:secrets` | — | secretlint, which looks for keys and credentials in every file. | `npm run audit:secrets` |

---

## Commands Run Without npm

In a clone of the repo, npm before version 12 prints the command it runs
ahead of that command's output. So a tool whose output goes into a file
is run there with `node`, from the repo's top folder; its flags are those
of its command above. A command the installed package gives prints its own
output alone.

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `node bin/end-user/tlst-install.js` | `--help` | The installer of what the tools need beside the package, as `npm run tlst-install` runs it. | `node bin/end-user/tlst-install.js` |
| `node bin/end-user/tlst-eldamo-lookup.js` | the flags of `tlst-eldamo-lookup` above | The lookup, as `npm run tlst-eldamo-lookup` runs it. | `node bin/end-user/tlst-eldamo-lookup.js grammar "soft mutation" > soft-mutation.txt` |
| `node bin/end-user/tlst-text-sounds.js` | the flags of `tlst-text-sounds` above | The sounds tool, as `npm run tlst-text-sounds` runs it. | `node bin/end-user/tlst-text-sounds.js text.txt > sounds.txt` |
| `node bin/end-user/tlst-spoken-reading.js` | the flags of `tlst-spoken-reading` above | The reading tool, as `npm run tlst-spoken-reading` runs it. | `node bin/end-user/tlst-spoken-reading.js --help` |
| `node bin/end-user/tlst-listening-page.js` | the flags of `tlst-listening-page` above | The builder of a listening page, as `npm run tlst-listening-page` runs it. | `node bin/end-user/tlst-listening-page.js --help` |
| `node bin/end-user/tlst-tolkien-language-and-speech-tools.js` | the flags of `tlst-tolkien-language-and-speech-tools` above | The command that prints the README, as `npm run tlst-tolkien-language-and-speech-tools` runs it. | `node bin/end-user/tlst-tolkien-language-and-speech-tools.js --print-readme` |
| `node bin/after-install.js` | `--help` | The package's install script, as `npm run postinstall` runs it. | `node bin/after-install.js --help` |

---

## See Also

- [`docs/engineering.md`](engineering.md) — the gates, the tests and CI,
  the checks GitHub Actions runs on each pull request and each push to
  `main`.
- [`docs/architecture.md`](architecture.md) — how the tools work.
- [LP Ranger's `docs/claude/CLAUDE-CI.md`](https://github.com/nottoseethesun/lp-ranger/blob/main/docs/claude/CLAUDE-CI.md)
  — the merge protocol of LP Ranger, the owner's bot that manages his 9mm V3
  liquidity positions, which these gates feed.
