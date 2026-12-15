# tolkien-language-and-speech-tools — Project Commands

Every command of tolkien-language-and-speech-tools, the owner's tools
for Sindarin and Quenya, two Elvish languages of J. R. R. Tolkien's, with
what each does and what to type. The three tools, the fetch of the
outside sources two of them read, and the builder of a listening page are
the commands of the package npm installs
([Install](../README.md#install)), run by their names, as
`text-sounds text.txt`. In a clone of the repo, every command runs
through npm, the package manager of Node, the program that runs
JavaScript outside a browser, from the repo's `package.json`, in the
repo's top folder; those five also run with `node`, at a terminal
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
npm run text-sounds -- text.txt --format json
```

A command that runs one of the repo's command lines passes `--help` on to
it, which then lists its options, examples of its common uses and its exit
codes: `npm run eldamo-lookup -- --help`.

---

## The Tools

The three tools are what the repo is for:
[`docs/language/translating.md`](language/translating.md) uses the lookup, and
[`docs/language/pronouncing.md`](language/pronouncing.md) the other two, for Sindarin;
[`docs/language/quenya.md`](language/quenya.md) uses all three for Quenya.
`fetch-outside-sources` is run first, once on a computer: it fetches the
two outside sources that the lookup and the reading tool read
([The Outside Sources](architecture.md#the-outside-sources)).
`listening-page` comes last: it builds a web page that plays a reading,
for the project the caption belongs to
([A Page That Plays the Reading](language/pronouncing.md#a-page-that-plays-the-reading)).
Each command ends with exit code 0 when it has done what was asked, and
with 1 otherwise. Each example below runs a command by its name, as the
installed package gives it; in a clone, the same command runs as
`npm run <name> -- <flags>` ([Passing Flags](#passing-flags)).

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `fetch-outside-sources` | `--help` | Fetches the outside sources two of the tools read, which the repo does not keep, into `outside-sources/` in a folder of the user's home ([The Outside Sources](architecture.md#the-outside-sources)): the data file of Eldamo, a lexicon of Tolkien's languages, for the lookup, and two Piper voices, neural voices, each with its settings, for the reading tool: one of Welsh speakers, which reads Sindarin, and a Finnish one, which reads Quenya. Each file comes from the commit that `lib/outside-sources.js` pins, and is refused unless its size and its SHA-256 are those written there. A file already there with that SHA-256 is kept, and any other is fetched again. Exit code 1 also says that a download failed or was refused. | `fetch-outside-sources` |
| `eldamo-lookup` | `<command>`, `[terms...]`, `--language <language>`, `--data-file <file>`, `--part`, `--names`, `--notes`, `--help` | Looks the words of one language up in `eldamo-data.xml`, Eldamo's data file: the copy `fetch-outside-sources` fetches, or the one `--data-file` names. The language is the one `--language` names by its key, of those the repo's settings define ([The Languages](architecture.md#the-languages)); without the option, it is the one the settings name, Sindarin as shipped. The command is `gloss`, for the words whose English gloss has each term; `word`, for the words whose Elvish form is each term; `grammar`, for the titles of the Sindarin grammar articles, or the one named; or `marks`, for the count of entries under each mark. A term is matched as a whole word, or as part of one with `--part`; `--names` lists names and phrases too; `--notes` shows each entry's sources and notes. Exit code 1 also says that nothing was found. | `eldamo-lookup gloss moon` |
| `text-sounds` | `<text-file>`, `--language <language>`, `--format <form>`, `--exceptions <file>`, `--help` | Prints the text of the file, written in one of Tolkien's languages, as its sounds: in the International Phonetic Alphabet, with a dot between syllables and a mark before each stressed one; with `--format espeak`, as the phoneme codes that a voice of espeak-ng, a speech synthesizer, reads; with `--format json`, as one object for each word. `--language` names the text's language as it does for `eldamo-lookup`; rules of sounds are written for Sindarin, in the codes of espeak-ng's Welsh voice, and for Quenya, in those of its Finnish voice. `--exceptions` names a JSON file of the words not spelt by the language's rules, each with its sounds. | `text-sounds text.txt --format json` |
| `spoken-reading` | `--figures <file>`, `--gloss <file>`, `--exceptions <file>`, `--out <file>`, `--language <language>`, `--voice <file>`, `--espeak-ng <program>`, `--ffmpeg <program>`, `--help` | Speaks the sentences of a gloss file with a Piper voice, raises the upper part of the voice's pitch range when the figures say so, and writes the reading as an MP3 file. The first four flags are required: the JSON file of the reading's figures, its speaker, pace, pauses and rise; the gloss, whose sentences are spoken; the JSON file of the words not spelt by the language's rules; and the file to write. `--language` names the sentences' language as it does for `eldamo-lookup`: Sindarin, or Quenya, the two that have rules of sounds and a voice. `--voice` names the voice's `.onnx` file; without it, the voice is the one `fetch-outside-sources` fetches for the language. `--espeak-ng` and `--ffmpeg` name those two programs, which must be installed, when they are not on the PATH. | `spoken-reading --figures reading.json --gloss gloss.json --exceptions names.json --out reading.mp3` |
| `listening-page` | `--page <file>`, `--gloss <file>`, `--reading <file>`, `--out <folder>`, `--language <language>`, `--help` | Builds a listening page, a web page that plays the spoken reading of a caption in one of Tolkien's languages and shows the caption's words, in the folder `--out` names: `index.html`, and a copy of the reading. The first four flags are required: the JSON file of the page's own words, the gloss that holds the caption, the reading, and the folder, which must be new, empty, or hold an earlier build alone. `--language` names the caption's language as it does for `eldamo-lookup`: the page takes that language's name and tag, and the gloss's sentences under its key. It publishes nothing: the folder is copied into the repo of the caption's project, whose own build of GitHub Pages publishes it. | `listening-page --page caption.page.json --gloss caption.gloss.json --reading caption.reading.mp3 --out ../listening-page` |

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
| `test` | — | Every test in `test/`, each stopped after a minute. | `npm test` |
| `test:coverage` | — | The tests, failing below 80% of lines covered. | `npm run test:coverage` |
| `check` | — | The gate: `lint`, `test:coverage`, then the three audits ([The Gate](engineering.md#the-gate-npm-run-check)). | `npm run check` |

---

## Commands That Are Usually Not Run Alone

`check`, `lint` and npm itself run these; each can be run alone to see one
check's result.

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `prepare` | — | Sets up husky's hooks. npm runs it after `npm ci` and `npm install`, and before it packs the folder, as `npm stage publish` does. | `npm run prepare` |
| `format:check` | — | Prettier in check mode: fails on a file it would change. `lint` runs it. | `npm run format:check` |
| `audit:deps` | — | npm audit of the packages the tools run on, failing on a vulnerability of high severity, then `audit:actionlint` and `audit:zizmor`. | `npm run audit:deps` |
| `audit:actionlint` | — | Checks every archive of actionlint's release against the SHA-256 that crypto-price-fetchers pins. | `npm run audit:actionlint` |
| `audit:zizmor` | — | Checks every archive of zizmor's release against the SHA-256 that crypto-price-fetchers pins. | `npm run audit:zizmor` |
| `audit:security` | — | The security lint, ESLint with `eslint-security.config.js`. | `npm run audit:security` |
| `audit:secrets` | — | secretlint, which looks for keys and credentials in every file. | `npm run audit:secrets` |

---

## Commands Run Without npm

In a clone of the repo, npm prints the command it runs ahead of that
command's output. So a tool whose output goes into a file is run there
with `node`, from the repo's top folder; its flags are those of its
command above. A command the installed package gives prints its own
output alone.

| Command | Flags | Description | Example |
| ------- | ----- | ----------- | ------- |
| `node bin/end-user/fetch-outside-sources.js` | `--help` | The fetch of the outside sources, as `npm run fetch-outside-sources` runs it. | `node bin/end-user/fetch-outside-sources.js` |
| `node bin/end-user/eldamo-lookup.js` | the flags of `eldamo-lookup` above | The lookup, as `npm run eldamo-lookup` runs it. | `node bin/end-user/eldamo-lookup.js grammar "soft mutation" > soft-mutation.txt` |
| `node bin/end-user/text-sounds.js` | the flags of `text-sounds` above | The sounds tool, as `npm run text-sounds` runs it. | `node bin/end-user/text-sounds.js text.txt > sounds.txt` |
| `node bin/end-user/spoken-reading.js` | the flags of `spoken-reading` above | The reading tool, as `npm run spoken-reading` runs it. | `node bin/end-user/spoken-reading.js --help` |
| `node bin/end-user/listening-page.js` | the flags of `listening-page` above | The builder of a listening page, as `npm run listening-page` runs it. | `node bin/end-user/listening-page.js --help` |

---

## See Also

- [`docs/engineering.md`](engineering.md) — the gates, the tests and CI,
  the checks GitHub Actions runs on each pull request and each push to
  `main`.
- [`docs/architecture.md`](architecture.md) — how the tools work.
- [LP Ranger's `docs/claude/CLAUDE-CI.md`](https://github.com/nottoseethesun/lp-ranger/blob/main/docs/claude/CLAUDE-CI.md)
  — the merge protocol of LP Ranger, the owner's bot that manages his 9mm V3
  liquidity positions, which these gates feed.
