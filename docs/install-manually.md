# tolkien-language-and-speech-tools — Install Manually

The steps that install by hand what the tools need beside the package,
for a computer where `tlst-install`, the second command of step 2 of the
README's install, does not work: Eldamo's lexicon and the voices, and
espeak-ng and ffmpeg. They come after step 1 of the README's install
and the first command of step 2 ([Install](../README.md#install)),
which install Node and the package.
Run them in a terminal; on Windows, in Command Prompt. Each step is
needed only by the tools it names.
[The Installer](architecture.md#the-installer) says how `tlst-install`
does the same work, and [`glossary.md`](glossary.md) introduces the
programs the steps run.

---

## Table of Contents

- [1. Fetch the Lexicon and the Voices](#1-fetch-the-lexicon-and-the-voices)
- [2. Install espeak-ng and ffmpeg](#2-install-espeak-ng-and-ffmpeg)

---

## 1. Fetch the Lexicon and the Voices

Needed by `tlst-eldamo-lookup` and `tlst-spoken-reading` alone. Others
hold rights in Eldamo's lexicon and in the voices, so the package does
not include them
([Sindarin manifest](../assets/sindarin/MANIFEST.md#outside-sources),
[Quenya manifest](../assets/quenya/MANIFEST.md#the-voice)). The tools
read them from a folder in your home. Make it, and go into it. On Linux
and macOS:

```bash
mkdir -p ~/.local/share/tolkien-language-and-speech-tools/outside-sources
cd ~/.local/share/tolkien-language-and-speech-tools/outside-sources
```

On Windows:

```bat
mkdir "%USERPROFILE%\.local\share\tolkien-language-and-speech-tools\outside-sources"
cd /d "%USERPROFILE%\.local\share\tolkien-language-and-speech-tools\outside-sources"
```

If you set `XDG_DATA_HOME`, the folder is in that instead. On Debian or
Ubuntu, install curl, which downloads the files:

```bash
sudo apt update
sudo apt install curl
```

Then, on every system, download the five files, each at the version the
package pins, and look a word up in the lexicon:

```bash
curl -fL -o eldamo-data.xml https://raw.githubusercontent.com/pfstrack/eldamo/35c48268993dcab6365c731d7b04883f3166a644/src/data/eldamo-data.xml
curl -fL -o cy_GB-bu_tts-medium.onnx https://huggingface.co/rhasspy/piper-voices/resolve/787e2bde51f316fdd6727dbe37b765f37c766413/cy/cy_GB/bu_tts/medium/cy_GB-bu_tts-medium.onnx
curl -fL -o cy_GB-bu_tts-medium.onnx.json https://huggingface.co/rhasspy/piper-voices/resolve/787e2bde51f316fdd6727dbe37b765f37c766413/cy/cy_GB/bu_tts/medium/cy_GB-bu_tts-medium.onnx.json
curl -fL -o fi_FI-harri-medium.onnx https://huggingface.co/rhasspy/piper-voices/resolve/787e2bde51f316fdd6727dbe37b765f37c766413/fi/fi_FI/harri/medium/fi_FI-harri-medium.onnx
curl -fL -o fi_FI-harri-medium.onnx.json https://huggingface.co/rhasspy/piper-voices/resolve/787e2bde51f316fdd6727dbe37b765f37c766413/fi/fi_FI/harri/medium/fi_FI-harri-medium.onnx.json
tlst-eldamo-lookup gloss moon
```

After an update of the tools, repeat this step: a new version may pin
new files.

**Check:** the last command lists the Sindarin words for "moon",
starting with `Ithil`.

**If it fails:** run again each `curl` that printed an error. The files
come from GitHub and Hugging Face, so the computer must reach both.

---

## 2. Install espeak-ng and ffmpeg

Needed by `tlst-spoken-reading` alone. espeak-ng, a speech synthesizer,
spells out the text's sounds for the voice. ffmpeg, a converter of
audio, writes the MP3 file, and raises the voice's pitch with its
`rubberband` filter.

On Debian or Ubuntu:

```bash
sudo apt update
sudo apt install espeak-ng ffmpeg
espeak-ng --version
ffmpeg -hide_banner -filters | grep rubberband
```

On another Linux, install espeak-ng and ffmpeg, with its rubberband
filter, with the system's own package manager.

On macOS, with [Homebrew](https://brew.sh), whose plain `ffmpeg` lacks
the filter, and whose `ffmpeg-full` takes the place of a plain one
already there:

```bash
brew install espeak-ng ffmpeg-full
brew link --force --overwrite ffmpeg-full
espeak-ng --version
ffmpeg -hide_banner -filters | grep rubberband
```

On Windows, with [Chocolatey](https://chocolatey.org/install), in a
Command Prompt run as administrator:

```bat
choco install espeak-ng ffmpeg
```

Then, in a new Command Prompt:

```bat
espeak-ng --version
ffmpeg -hide_banner -filters | findstr rubberband
```

**Check:** espeak-ng prints its version, and ffmpeg a line with
`rubberband` in it.

**If it fails:** a program that is not found did not install, or is not
on the PATH: read what its install printed, or give `tlst-spoken-reading`
the program's path with `--espeak-ng` or `--ffmpeg`. If ffmpeg prints
no line, it lacks the filter: give `tlst-spoken-reading` one that has
it, with `--ffmpeg`.
