# Publishing to npm

The owner's guidelines for publishing one of his repos on the npm
registry, as this repo is published as `tolkien-language-and-speech-tools`.
They are written for this repo first, and are meant for his other repos
once they have held through some releases here. They give what a
published package holds, where a published tool keeps the files of the
person who runs it, how the repo is built with npm 12, the workflow that
stages a version, the setup on npm, and the steps of a release. The
tools and terms they name are in [`glossary.md`](glossary.md).

A repo on npm installs with one command, from any folder, with no clone:
`npm install --global tolkien-language-and-speech-tools` puts this
repo's six commands on the computer, the three tools, the installer of
what the tools need beside the package, the builder of a listening page
and the command that prints the README
([The Tools](architecture.md#the-tools)). A version on npm
never changes, so each install of it gives the same files.

---

## Table of Contents

- [The Package](#the-package)
  - [Its Fields](#its-fields)
  - [What It Ships](#what-it-ships)
  - [Its Dependencies](#its-dependencies)
- [The User's Files, Outside the Package](#the-users-files-outside-the-package)
- [Building with npm 12](#building-with-npm-12)
- [The Workflow That Stages a Version](#the-workflow-that-stages-a-version)
- [The Setup on npm](#the-setup-on-npm)
- [A Release](#a-release)
- [A Version Taken Back](#a-version-taken-back)
- [Before a Repo's First Version](#before-a-repos-first-version)

---

## The Package

npm publishes what `npm pack` makes of the repo: an archive of the files
the package ships, with its `package.json`, which says what the package
is and what it needs. Three tests hold this repo's package to the rules
below: `test/npm-package.test.js` to its name, its repository, the
absence of `private`, its bins, its exports and what `npm pack --dry-run`
lists; `test/readme-examples.test.js` to the README's examples of its
modules' use, which import only what its exports give; and
`test/dependencies.test.js` to its dependencies, its `allowScripts` and
its licence.

### Its Fields

These fields of `package.json` say what the package is, and how npm
installs it:

| Field | What it holds | Why |
| ----- | ------------- | --- |
| `name` | The package's name on npm: the repo's own, when npm has no package of that name. `npm view <name>` answers 404 for a name no package has. | The name is the package's address on npm, and the one `npm install` takes. |
| `version` | Its version, by semantic versioning, such as `1.0.0`. | npm refuses a version it has already published ([A Version Taken Back](#a-version-taken-back)). |
| `description`, `keywords` | What the package is, in a sentence, and the words npm's search finds it by. | npm's site shows them. |
| `repository` | The repo on GitHub: `{"type": "git", "url": "git+https://github.com/<owner>/<repo>.git"}`. | npm's trust in the workflow that stages a version ([The Setup on npm](#the-setup-on-npm)) takes the repository from it when no other is named, and npm checks a version's provenance against it. |
| `license` | The repo's licence, as SPDX names it, such as `Apache-2.0`. | npm's site shows it. |
| `engines` | The versions of Node the code runs on, such as `>=24`. | npm warns at an install on a Node it does not name. |
| `bin` | The package's bins: each command, by name, with its start file. | A start file's first line is `#!/usr/bin/env node`, so the computer runs it with Node, and git keeps the file executable. |
| `exports` | The modules a program imports, each by a name under the package's, such as `tolkien-language-and-speech-tools/languages` for `lib/languages.js`, and `package.json`. | Node lets a program import only those, so the package's other files can change from one version to the next without breaking a program; without `exports`, a program imports any file the package ships, by its path, such as `tolkien-language-and-speech-tools/lib/languages.js`. [Run Programmatically](../README.md#run-programmatically) shows each in use. |
| `files` | What the package ships ([What It Ships](#what-it-ships)). | Without it, npm ships every file in the repo's folder that `.gitignore`, or an `.npmignore`, does not ignore: the tests, the docs, and any file git does not keep yet. |
| `allowScripts` | Each dependency whose install script the repo's own installs run, or refuse. | [Its Dependencies](#its-dependencies) says how npm 12 decides. |

A package that holds `"private": true` is one npm refuses to publish, so
a published package holds no `private` field.

### What It Ships

`files` names what the package ships of the repo's own work: the files
the tools read as they run, and no test, doc, workflow or example. npm
adds to them, whatever `files` says, `package.json`, the README, the
licence, a `COPYING` file and the files `main`, `browser` and `bin` name,
and never ships `.git`, `.npmrc`, `node_modules` or `package-lock.json`. This repo ships its commands, the
script npm runs after it installs the package, its modules, its shipped
defaults and the page the builder of a listening page fills:

```json
"files": ["assets/listening-page/", "bin/after-install.js", "bin/end-user/", "config-example.json", "lib/"]
```

`npm pack --dry-run` lists every file the package would ship, and its
size, and publishes nothing.

### Its Dependencies

Each dependency comes from npm, by a range of its versions, such as
`^2.1.0`. npm 12 installs no dependency from git or from a url
(`allow-git` and `allow-remote` are `none`), in the repo and in each
project that installs the package. So a repo of the owner's that another
one installs is published on npm too, and taken from there, as
crypto-price-fetchers, the owner's library of the code his repos share,
is ([crypto-price-fetchers](architecture.md#crypto-price-fetchers)).

npm installs a package's `dependencies` for whoever installs it, and its
`devDependencies` only in its own working copy. So the code a package
ships imports only what `dependencies` names, and a helper from a library
whose own dependencies the tools never use is copied into the repo rather
than installed: this repo takes crypto-price-fetchers as a development
package alone, for its tests and its lint, and keeps copies of the
helpers its tools use, so installing the tools installs none of that
library's dependencies, such as ethers. `test/npm-package.test.js` holds
the code the package ships to importing only what `dependencies` names.

A dependency's install script is code the package's author runs on the
computer that installs it, as it installs, so each is read before it is
allowed. npm 12 runs one only when the install allows it. An install in a
project reads `allowScripts`, in the project's `package.json`, which
allows a package's script with `true`, by the package's name or at a
version, and refuses it with `false`. A global install, or npx, which
have no project, reads the install's `--allow-scripts`, as
`npm install --global --allow-scripts=<package> <name>`, or the
`allow-scripts` setting, in the environment or in the user's `.npmrc`.
npm never reads the `allowScripts` of a package it installs, so a repo's
entries hold for the installs in its own folder, such as `npm ci`, and
whoever installs the package decides for their own. npm 12's
`install-scripts` keeps a project's entries:

```bash
npm install-scripts ls                   # the installed packages whose scripts no entry covers
npm install-scripts approve <package>    # allow its script, at the version installed
npm install-scripts deny <package>       # refuse it, at every version
```

This repo refuses onnxruntime-node's. onnxruntime-node, the package that
runs the voice, ships the library that runs it on the processor in its
own package, as its authors publish it, and its script fetches only the
files a graphics card would run the voice with, on Linux on x64, which
the reading does not use.

The repo's own package has one install script, its `postinstall`,
`bin/after-install.js`, which fetches nothing. At a global install, it
writes to the terminal that more is left to install, and that
`tlst-install` installs it ([The Installer](architecture.md#the-installer)).
It writes to the terminal itself, `/dev/tty` on Linux and
macOS and the console on Windows, since npm 11 shows what an install
script prints only when the script fails. npm 12 runs it only when the
install allows it, as it does any package's script. Step 2 of the
README's install skips it, and onnxruntime-node's, with
`--ignore-scripts`, since its reader is following the steps already
([2. Install the Tools](../README.md#2-install-the-tools)). The package ships no
program but its JavaScript; the programs a tool runs, such as espeak-ng
and ffmpeg, are installed apart from it, by `tlst-install` or by hand.

## The User's Files, Outside the Package

The user of a published tool is the person who installed it and runs it.
npm installs a package in a folder of its own, which it empties and
fills again at each update, and which a global install may put where its
user cannot write. So a published tool writes nothing in its own folder.
It reads the files that are its user's from two folders of the user's
home, each a folder of the repo's name, as the XDG Base Directory
Specification sets them out: one under `$XDG_CONFIG_HOME`, for the
user's settings, such as `config.json`, and one under `$XDG_DATA_HOME`,
for the user's data, such as the outside sources. The specification says
where each is when its variable is unset, empty or not an absolute path
([the glossary](glossary.md#terms)).

This repo's `lib/home-folders.js` gives the two folders, working each out
from the environment when it is asked for, and
[The Languages](architecture.md#the-languages) and
[The Outside Sources](architecture.md#the-outside-sources) say what the
tools read from them. The shipped defaults, `config-example.json`, are no
file of the user's: they ship with the package, and the tools read them
from its folder. A tool's help names where it reads the user's files,
and a clone of the repo reads them from the same two folders.

## Building with npm 12

The repo is built with npm 12, which differs from npm 11, the npm that
Node 24 and 26 come with, in these ways, as npm 12.0.0's release notes
list:

- It installs no dependency from git or from a url, and runs no
  dependency's install script that the install does not allow
  ([Its Dependencies](#its-dependencies)).
- It runs on Node 24 from 24.15, and on Node 26.
  `npm install --global npm@12` puts it in place of npm 11 for the Node
  install that runs the command, in every project run with that Node, so
  it is run once for each Node install.
- It refuses a flag it does not know. So a program's own flags go after
  `--` in `npm run` and `npm exec`, as in `npm run tlst-text-sounds -- --help`.
  npx puts that `--` in itself, before the program's name, save after
  `--no`, or another `--no-` option but `--no-install`, whose next word it
  takes as the option's value; so a `--` follows such an option, as in
  `npx --no -- tlst-text-sounds ithil.txt`.
- `npm pack --json` and `npm publish --json` print an object of each
  package, by its name, and `npm view --json` always prints an array.

A setting that a package's install script reads, such as
onnxruntime-node's `onnxruntime-node-install`, is a key npm does not
know, and npm warns of such a key in `.npmrc`, as it has since npm 11.2.
`allowScripts` refuses that script, from `package.json`, instead, so the
repo holds no `.npmrc`.

Each job of CI that runs npm installs npm 12 after setting up Node, the
major version `NPM_VERSION` names in its workflow:

```yaml
env:
  NPM_VERSION: "12"
...
      - name: Install npm ${{ env.NPM_VERSION }}
        run: npm install --global "npm@${NPM_VERSION}"
```

zizmor reports that step, of low severity, as a package installed outside
a lockfile, and the lint fails only on a finding of high severity
([Lint](engineering.md#lint)).

## The Workflow That Stages a Version

`.github/workflows/publish.yml` runs when the owner publishes a release
on GitHub. It stages the release's version on npm, where no one can
install it until the owner approves it. Its job:

1. checks out the release's commit, keeping no credentials in it
   (`persist-credentials: false`);
2. sets up Node with npm's registry and no cache
   (`package-manager-cache: false`), so the package is built from what
   `npm ci` installs, and never from a cache another workflow could have
   written;
3. installs npm 12;
4. stops with an error when the release's tag is not the version
   `package.json` holds;
5. ends with success, staging nothing, when npm has published the version
   already, as `npm view` finds it; `npm view` does not find a version
   that waits staged, and the job's try to stage it again fails;
6. installs the packages with `npm ci` and runs the gate,
   `npm run check` ([The Gate](engineering.md#the-gate-npm-run-check));
7. stages the version with `npm stage publish --provenance`.

The workflow holds no npm token: it is given no permission by default
(`permissions: {}`), and its job asks for two, to read the repo
(`contents: read`) and to ask GitHub for the token npm's trusted
publishing takes (`id-token: write`). The job runs in the GitHub
environment named `npm`, which npm's trust in the workflow names, so a
token GitHub gives a job outside it is refused. Each action the workflow
uses is named by its commit, with its release in a comment, as zizmor
asks of every workflow.

## The Setup on npm

The owner sets the package up once, on his computer, logged in to npm.
npm's account must ask for a second factor at login, which `npm trust`
and `npm stage approve` need.

1. Log in, in a browser that `npm login` opens:

   ```bash
   npm login
   ```

2. Stage the first version from the merged commit, in a working copy of
   it set up as [Quick Start](engineering.md#quick-start) sets one up,
   where `npm run check` passes. `npm stage publish` packs the folder,
   running its `prepare` script, which sets up husky's hooks, stages the
   version without asking for a
   second factor, and prints its id, as
   `+ <name>@<version> (staged with id <id>)`. `npm stage approve`, given
   that id, asks for the second factor and publishes the version. npm
   sets a package's trust only once the package exists, so its first
   version is staged from the computer, and carries no provenance, which
   npm records only for a version a workflow stages or publishes.

   ```bash
   npm stage publish
   npm stage approve <stage-id>
   ```

3. With `npm trust`, npm's command that names the workflow npm trusts to
   stage or publish a package, let `publish.yml`, run in the environment
   `npm`, stage a version, and do nothing more; then list the trust to
   check it:

   ```bash
   npm trust github tolkien-language-and-speech-tools --file publish.yml --repo nottoseethesun/tolkien-language-and-speech-tools --env npm --allow-stage-publish --yes
   npm trust list tolkien-language-and-speech-tools
   ```

   `--allow-stage-publish` without `--allow-publish` lets the workflow
   stage a version and never publish one, as npm advises. `--yes` takes
   npm's question of whether to go on as answered.

4. On the package's page on npm's site, in its settings, under
   publishing access, choose "Require two-factor authentication and
   disallow bypass 2fa tokens (recommended)", so no token publishes a
   version.
   Trusted publishing goes on working.

A command that needs the second factor opens npm's sign-in in the
browser and waits for it, so it runs in a terminal of the owner's own:
run through a program that cannot wait, such as an agent's shell, it
stops with `EOTP`. One that asks for a one-time password instead takes
it as `--otp=<code>`, which a passkey does not give.

## A Release

Each version after the first reaches npm in two halves: `publish.yml`
stages it, and the owner's approval publishes it.

1. On a branch, the change raises `version` in `package.json` by semantic
   versioning, and reaches `main` by the eight steps of LP Ranger, the
   owner's repo whose coding standards this repo follows
   ([CI and Branch Protection](engineering.md#ci-and-branch-protection)).
2. The owner publishes a release on GitHub whose tag is that version,
   with no `v`, such as `1.1.0`.
3. `publish.yml` stages the version, after the gate passes on the
   release's commit.
4. The owner approves it, logged in to npm, by the id `npm stage list`
   gives:

   ```bash
   npm stage list tolkien-language-and-speech-tools
   npm stage approve <stage-id>
   ```

5. `npm view tolkien-language-and-speech-tools version` prints the new
   version, and the package's page on npm's site shows its provenance.

A release cut for a version npm has published already, as for the first
one, which was staged from the computer, ends the workflow with success
and stages nothing.

## A Version Taken Back

`npm deprecate <name>@<version> "<why>"` marks a version as one not to
use: npm shows the message at each install of it, and still installs it.
`npm unpublish <name>@<version>` deletes the version, within the limits
of npm's policy on taking versions back; its number is never used again,
and a package whose every version is deleted takes no new one for 24
hours. A fix is published as a new version, and the faulty one
deprecated.

## Before a Repo's First Version

A repo is ready for its first version when:

- npm has no package of its name, or the owner's is the one npm has;
- `package.json` holds the fields of [Its Fields](#its-fields), and no
  `private`;
- `files` names what the tools read, and tests hold the package's name,
  repository, bins, dependencies and `allowScripts`, and what
  `npm pack --dry-run` lists;
- each command's start file begins with `#!/usr/bin/env node` and is
  executable;
- each dependency comes from npm, and each install script is approved or
  refused in `allowScripts`;
- the code the package ships imports only what `dependencies` names;
- no tool writes in its own folder
  ([The User's Files, Outside the Package](#the-users-files-outside-the-package));
- `publish.yml` is on `main`, and zizmor reports no finding of high
  severity in any workflow;
- the README's install is `npm install --global <name>`, with
  `--ignore-scripts` before the name when the tools need no install
  script, as here, and its steps run the commands by their names.
