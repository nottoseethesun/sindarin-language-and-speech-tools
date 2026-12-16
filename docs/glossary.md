# Glossary

The tools and terms that [`publishing-to-npm.md`](publishing-to-npm.md)
and the checks of the gate name without introducing them: each is said
once, here. A part of this repo of its own, such as the gate or the
listening page, is introduced in the doc that is its home.

## Table of Contents

- [Programs and Services](#programs-and-services)
- [Publishing to npm](#publishing-to-npm)
- [Terms](#terms)

## Programs and Services

- **Node** (Node.js): an outside party's program that runs JavaScript
  outside a browser.
  Every tool here runs on it.
- **npm**: Node's package manager. It installs the packages a
  `package.json` names, from the **npm registry**, npm's service of
  published packages, whose site is npmjs.com; it runs the commands a
  `package.json` names, as `npm run <command>`; and it publishes a
  package on the registry. `package-lock.json`, the lockfile, records the
  exact version of each package npm installed, which `npm ci` installs.
  **npx** runs a command of a package, installed or fetched, and
  `.npmrc` is npm's file of settings, a project's or a user's.
- **git**: an outside party's version-control program, which keeps the
  repo's history.
  **GitHub**: the website that hosts the repo. A **release** on GitHub is
  a version of the repo, named by a git tag, with notes.
- **GitHub Actions**: GitHub's service that runs a repo's **workflows**,
  the files in `.github/workflows/`, on GitHub's computers. A workflow's
  jobs run on a push, a pull request or a release, and **CI**, continuous
  integration, is the repo's workflows that check each change, one of
  which runs the gate ([CI and Branch Protection](engineering.md#ci-and-branch-protection)).
  An **action** is code a workflow's step runs, named by its repository
  and a tag or a commit. A job may run in an **environment**,
  a name the repo's settings on GitHub define, which a service such as
  npm can require of a job before it trusts it.
- **zizmor**: zizmorcore's program that checks a repo's workflows, and
  the actions it defines, for security problems: an action named by a
  tag, which its owner can move to other code, rather than by its commit;
  a permission broader than a job needs; a cache a publishing job reads,
  which another workflow can write. Each finding has a severity:
  informational, low, medium or high. [Lint](engineering.md#lint) says
  how the lint runs it.
- **LXD**: Canonical's manager of system containers on Linux. A
  container runs a whole Linux, launched from an image such as Ubuntu's,
  apart from the computer that runs it; `lxc` is LXD's command line, and
  `lxd init` sets LXD up.
- **apt**, **Homebrew** and **Chocolatey**: the package managers that
  install programs on a system, with the programs they need: apt
  Debian's and Ubuntu's, Homebrew an outside party's for macOS, and
  Chocolatey an outside party's for Windows. apt installs for the whole
  computer, so it runs under **sudo**, which runs a command as the
  computer's administrator once the user gives a password; Chocolatey
  installs only in a terminal run as administrator
  ([The Installer](architecture.md#the-installer)).
- **curl**: an outside party's program that downloads the file at a
  web address. macOS and Windows 10 and later come with it; on Linux, the
  system's package manager installs it ([Install Manually](install-manually.md)).
- **espeak-ng** and **ffmpeg**: outside parties' programs, which the
  reading tool runs,
  installed on the computer apart from the package: espeak-ng, a speech
  synthesizer, and ffmpeg, a converter of audio, with ffplay, the player
  that comes with it
  ([The Reading](architecture.md#the-reading)).

## Publishing to npm

- **Publishing** a package puts a version of it on the npm registry, for
  anyone to install. **Staged publishing** puts the version there unseen,
  until one of the package's maintainers approves it with a second factor
  ([Terms](#terms)).
- **Trusted publishing** lets a GitHub Actions workflow publish or stage a
  version with a short-lived token GitHub gives the run, in place of a
  token stored with the repo: npm takes it because the package's settings
  on npm trust that workflow, by its repo, its file and its environment.
- **Provenance**: npm's signed, public record of the repository, the
  workflow and the commit a version was built from, which npm shows on the
  version's page.
- A package's **bins** are the commands it gives, each a name with its
  start file, which npm puts on the computer's path at a global install,
  `npm install --global <name>`.
- A package's **install script** is a script npm runs as it installs the
  package: its `preinstall`, `install` or `postinstall`. npm 12 runs one
  only when the install allows it
  ([Its Dependencies](publishing-to-npm.md#its-dependencies)).

## Terms

- **Semantic versioning**: numbering a package's versions with three
  numbers, such as 2.1.0, of which the first rises for a change that
  breaks what uses the package, the second for something new, and the
  third for a fix. A range such as `^2.1.0` takes any version from 2.1.0
  up to, but not including, 3.0.0.
- **Second factor**, of two-factor authentication (2FA): a proof a login
  asks for besides the password, such as a code from an app, a
  **one-time password**, or a touch of a security key.
- **SHA-256**: a function that gives a fingerprint of a file's contents,
  64 hexadecimal digits long, which any change to the file changes.
- **SPDX**: the standard list of licences' names, such as `Apache-2.0`,
  by which a `package.json` names its package's licence.
- **The XDG Base Directory Specification**: the rules, which most
  command-line tools on Linux and macOS follow, for where a program keeps
  a user's files: settings in the folder `$XDG_CONFIG_HOME` names, or in
  `~/.config` when it is unset, empty or not an absolute path, and data
  in the folder `$XDG_DATA_HOME` names, or likewise in `~/.local/share`.
