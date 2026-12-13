/**
 * Looks words of one language up, and reads that language's grammar
 * articles, in Eldamo's data file.
 * @module lib/eldamo-lookup
 *
 * What: Eldamo, Paul Strack's Elvish Data Model, is a lexicon of the
 * languages J. R. R. Tolkien invented. It publishes its whole content as
 * one xml file, `eldamo-data.xml`, which this repo does not keep and
 * `npm run fetch-outside-sources` fetches. Eldamo files each word under a
 * stage of its language, by a code: for Sindarin, `s`; for Noldorin,
 * Sindarin's stage of the 1930s and 1940s, `n`; and for neo-Sindarin,
 * words adapted or coined since Tolkien, `ns`. This module reads that
 * file's entries for the stages it is handed, which are one language's,
 * as the repo's settings define it (`lib/languages.js`); finds the
 * entries whose English gloss or Elvish form has a term; and gives the
 * grammar articles the same file holds for the first of those stages.
 * `docs/language/translating.md` says how the lookup is used.
 *
 * How: `entriesOf` walks the xml once, tag by tag, keeping for each
 * `word` element of those stages its attributes and what its own
 * children say: the word Eldamo recommends instead, its sources, the
 * forms the sources attest, and its notes. It needs no xml package:
 * Eldamo's file is read with the few rules of xml it uses. `glossMatches`
 * and `wordMatches` compare a term with an entry as text, never as a
 * regular expression.
 *
 * Fit: `bin/end-user/eldamo-lookup.js` is its command line. The module
 * prints nothing, and reads a file only when `readEntries` is called.
 */

import fs from "node:fs";

/** The kinds of entry that are names or phrases, not words. */
const NAME_KINDS = new Set([
  "masc-name",
  "fem-name",
  "place-name",
  "proper-name",
  "collective-name",
  "family-name",
  "phrase",
]);

/** How many entries a listing shows for one term. */
export const LISTING_LIMIT = 30;

/** The marks that number the entries of one spelling, and a stem's hyphen. */
const WORD_TRIMMINGS = /[¹²³⁴⁵⁶⁷⁸⁹]|-$/gu;

/** The characters that xml writes as entities, by entity name. */
const ENTITIES = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

/**
 * Text with xml's entities turned back into their characters.
 *
 * @param {string} text - The text as the file writes it
 * @returns {string} The text it stands for
 */
function decoded(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-z]+);/g, (whole, name) => {
    if (name.startsWith("#x"))
      return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
    if (name.startsWith("#"))
      return String.fromCodePoint(Number.parseInt(name.slice(1), 10));
    return ENTITIES[name] ?? whole;
  });
}

/**
 * Where a tag that starts at a place in the xml ends: its closing `>`,
 * passing over any `>` inside a quoted attribute value.
 *
 * @param {string} xml - The xml
 * @param {number} start - Where the tag's `<` is
 * @returns {number} Where its `>` is, or -1 when the tag never ends
 */
function tagEnd(xml, start) {
  let quote = "";
  for (let at = start + 1; at < xml.length; at += 1) {
    const character = xml[at];
    if (quote !== "") {
      if (character === quote) quote = "";
    } else if (character === '"' || character === "'") quote = character;
    else if (character === ">") return at;
  }
  return -1;
}

/**
 * Where a part of the xml that is not a tag ends.
 *
 * @param {string} xml - The xml
 * @param {string} mark - What ends the part, such as `-->`
 * @param {number} from - Where the part starts
 * @returns {number} Where the mark is
 * @throws {Error} When the part never ends
 */
function markAfter(xml, mark, from) {
  const at = xml.indexOf(mark, from);
  if (at === -1) throw new Error(`The xml has a part that never ends: ${mark}`);
  return at;
}

/**
 * A tag's name and attributes.
 *
 * @param {string} inside - The tag's text between `<` and `>`
 * @returns {{name: string, attributes: Object<string, string>}} The name, and each attribute's value, decoded
 */
function tagOf(inside) {
  const name = /^[^\s/]+/.exec(inside)[0];
  const attributes = {};
  for (const [, key, double, single] of inside.matchAll(
    /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
  ))
    attributes[key] = decoded(double ?? single);
  return { name, attributes };
}

/**
 * The pieces of an xml text, in order: each start tag, end tag and run of
 * text. Comments and processing instructions are passed over.
 *
 * @param {string} xml - The xml
 * @yields {{kind: string, name?: string, attributes?: Object<string, string>, closed?: boolean, text?: string}} A piece: `start`, with `closed` for a tag that is its own end, `end` or `text`
 */
function* piecesOf(xml) {
  let at = 0;
  while (at < xml.length) {
    const open = xml.indexOf("<", at);
    if (open === -1) break;
    if (open > at) yield { kind: "text", text: decoded(xml.slice(at, open)) };
    if (xml.startsWith("<![CDATA[", open)) {
      const close = markAfter(xml, "]]>", open);
      yield { kind: "text", text: xml.slice(open + 9, close) };
      at = close + 3;
    } else if (xml.startsWith("<!--", open))
      at = markAfter(xml, "-->", open) + 3;
    else if (xml.startsWith("<?", open)) at = markAfter(xml, "?>", open) + 2;
    else {
      const close = tagEnd(xml, open);
      if (close === -1) throw new Error("The xml has a tag that never ends");
      const inside = xml.slice(open + 1, close);
      if (inside.startsWith("/"))
        yield { kind: "end", name: inside.slice(1).trim() };
      else if (!inside.startsWith("!"))
        yield {
          kind: "start",
          ...tagOf(inside),
          closed: inside.endsWith("/"),
        };
      at = close + 1;
    }
  }
}

/**
 * Text without the markup it holds, on one line.
 *
 * @param {string} text - The text, which may hold tags
 * @returns {string} Its words
 */
function plainText(text) {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * An entry, as a `word` element's attributes give it.
 *
 * @param {Object<string, string>} attributes - The element's attributes
 * @param {number} rank - The place of its stage among the stages read, 0 for the first
 * @returns {object} The entry, with nothing yet from the element's children
 */
function entryOf(attributes, rank) {
  return {
    stage: attributes.l,
    rank,
    word: attributes.v ?? "",
    kind: attributes.speech ?? "",
    gloss: attributes.gloss ?? "",
    neoGloss: attributes.ngloss ?? "",
    mark: attributes.mark ?? "",
    oldStart: attributes.tengwar ?? "",
    useInstead: [],
    see: [],
    combinedInto: [],
    sources: [],
    attestedForms: [],
    notes: "",
  };
}

/** The elements that name another word, with the entry's list each fills. */
const POINTERS = {
  deprecated: "useInstead",
  see: "see",
  combine: "combinedInto",
};

/**
 * Takes in a start tag that stands inside an entry's `word` element.
 *
 * @param {{name: string, entry: ?object, source?: string}} parent - The element the tag stands in
 * @param {{name: string, attributes: Object<string, string>}} piece - The start tag
 */
function takeChild(parent, piece) {
  const { entry } = parent;
  const { name, attributes } = piece;
  if (parent.name === "word" && Object.hasOwn(POINTERS, name))
    entry[POINTERS[name]].push(`${attributes.l ?? ""}.${attributes.v ?? ""}`);
  else if (parent.name === "word" && name === "ref")
    entry.sources.push(attributes.source ?? "");
  else if (parent.name === "ref" && name === "inflect")
    entry.attestedForms.push(`${attributes.form ?? ""}=${parent.form}`);
}

/**
 * The frame of an element that is open: what its children need of it.
 *
 * @param {?{name: string, entry: ?object}} parent - The element it stands in
 * @param {{name: string, attributes: Object<string, string>}} piece - Its start tag
 * @param {string[]} stages - The codes of the stages read, in their order
 * @returns {{name: string, entry: ?object, form?: string, text?: string[]}} The frame
 */
function frameOf(parent, piece, stages) {
  const { name, attributes } = piece;
  if (name === "word") {
    const rank = stages.indexOf(attributes.l);
    return { name, entry: rank === -1 ? null : entryOf(attributes, rank) };
  }
  const entry = parent?.entry ?? null;
  const own = parent?.name === "word" && entry !== null;
  if (name === "ref" && own) return { name, entry, form: attributes.v ?? "" };
  if (name === "notes" && own && entry.notes === "")
    return { name, entry, text: [] };
  return { name: `in-${name}`, entry: null };
}

/**
 * The entries of Eldamo's data for the stages of one language.
 *
 * @param {string} xml - The text of `eldamo-data.xml`
 * @param {string[]} stages - Eldamo's codes of the stages to read, in the order they are listed in, such as `s`, `n` and `ns` for Sindarin
 * @returns {object[]} The entries, in the file's order: each with its stage, the place of that stage among those read, its word, kind, gloss, the gloss Eldamo gives it for new texts, mark, older start, the words Eldamo recommends instead, sees it with or combines it into, up to eight sources, up to sixteen attested forms, and its notes
 * @throws {Error} When the xml has a tag, or another part, that never ends
 */
export function entriesOf(xml, stages) {
  const entries = [];
  const open = [];
  for (const piece of piecesOf(xml)) {
    const parent = open.at(-1);
    if (piece.kind === "text") {
      if (parent?.text !== undefined) parent.text.push(piece.text);
    } else if (piece.kind === "end") {
      const frame = open.pop();
      if (frame?.text !== undefined)
        frame.entry.notes = plainText(frame.text.join(""));
    } else {
      if (parent?.entry) takeChild(parent, piece);
      const frame = frameOf(parent, piece, stages);
      if (frame.name === "word" && frame.entry !== null)
        entries.push(frame.entry);
      if (!piece.closed) open.push(frame);
    }
  }
  for (const entry of entries) {
    entry.sources = entry.sources.slice(0, 8);
    entry.attestedForms = [...new Set(entry.attestedForms)].sort().slice(0, 16);
  }
  return entries;
}

/**
 * Reads the entries of Eldamo's data file.
 *
 * @param {string} file - The path of `eldamo-data.xml`
 * @param {string[]} stages - Eldamo's codes of the stages to read, in the order they are listed in
 * @returns {object[]} The entries, as `entriesOf` gives them
 * @throws {Error} When the file cannot be read, or its xml has a tag that never ends
 */
export function readEntries(file, stages) {
  return entriesOf(fs.readFileSync(file, "utf8"), stages);
}

/**
 * Whether an English gloss has a term.
 *
 * @param {object} entry - The entry
 * @param {string} term - The term, a word or several
 * @param {boolean} asPart - Whether the term may be part of a word; otherwise it must be whole words of the gloss
 * @returns {boolean} True when the entry's gloss, or the gloss Eldamo gives it for new texts, has the term
 */
export function glossMatches(entry, term, asPart) {
  const wanted = term.toLowerCase();
  return [entry.gloss, entry.neoGloss].some((gloss) => {
    const text = gloss.toLowerCase();
    if (asPart) return text.includes(wanted);
    const words = ` ${text.split(/[^\p{L}\p{N}'’-]+/u).join(" ")} `;
    return words.includes(` ${wanted} `);
  });
}

/**
 * Whether an entry's Elvish form is a term.
 *
 * @param {object} entry - The entry
 * @param {string} term - The term
 * @param {boolean} asPart - Whether the term may be part of the form; otherwise it must be the form, with or without the mark that numbers it and a stem's hyphen
 * @returns {boolean} True when it is
 */
export function wordMatches(entry, term, asPart) {
  const wanted = term.toLowerCase();
  const word = entry.word.toLowerCase();
  if (asPart) return word.includes(wanted);
  return word === wanted || word.replace(WORD_TRIMMINGS, "") === wanted;
}

/**
 * The entries that have a term, those of the first stage first, then by
 * word.
 *
 * @param {object[]} entries - The entries
 * @param {function(object, string, boolean): boolean} matches - `glossMatches` or `wordMatches`
 * @param {string} term - The term
 * @param {{part?: boolean, names?: boolean}} [how] - Whether the term may be part of a word, and whether names and phrases are listed too
 * @returns {object[]} The entries found; no grammar article is among them
 */
export function entriesWith(entries, matches, term, how = {}) {
  return entries
    .filter(
      (entry) =>
        entry.kind !== "grammar" &&
        (how.names === true || !NAME_KINDS.has(entry.kind)) &&
        matches(entry, term, how.part === true),
    )
    .sort((a, b) => {
      const byStage = a.rank - b.rank;
      if (byStage !== 0) return byStage;
      return a.word < b.word ? -1 : Number(a.word > b.word);
    });
}

/**
 * An entry on one line: its stage, mark, word, older start, kind, gloss,
 * what Eldamo says to use instead, and the forms the sources attest.
 *
 * @param {object} entry - The entry
 * @returns {string} The line, cut at 420 characters
 */
export function lineOf(entry) {
  let line = `${entry.stage.padStart(2)} ${entry.mark.padEnd(2)} ${entry.word}`;
  if (entry.oldStart !== "") line += ` [${entry.oldStart}]`;
  line += `  [${entry.kind}] "${entry.gloss}"`;
  if (entry.neoGloss !== "") line += ` (neo: "${entry.neoGloss}")`;
  if (entry.useInstead.length > 0)
    line += `  ⚠ use ${entry.useInstead.join(", ")}`;
  if (entry.combinedInto.length > 0)
    line += `  → ${entry.combinedInto.join(", ")}`;
  if (entry.attestedForms.length > 0)
    line += `  | attested: ${entry.attestedForms.join("; ")}`;
  return line.slice(0, 420);
}

/**
 * The grammar articles of the first stage read, the language's own: for
 * Sindarin, those Eldamo files under `s`.
 *
 * @param {object[]} entries - The entries
 * @returns {{title: string, text: string}[]} Each article's title and text, by title
 */
export function grammarArticles(entries) {
  return entries
    .filter((entry) => entry.kind === "grammar" && entry.rank === 0)
    .map((entry) => ({ title: entry.word, text: entry.notes }))
    .sort((a, b) => (a.title < b.title ? -1 : Number(a.title > b.title)));
}

/**
 * How many entries each stage has under each mark.
 *
 * @param {object[]} entries - The entries
 * @returns {{stage: string, mark: string, count: number}[]} The counts, by stage, then by mark
 */
export function markCounts(entries) {
  const counts = new Map();
  for (const { stage, mark } of entries) {
    const key = `${stage}\u0000${mark}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.keys()].sort().map((key) => {
    const [stage, mark] = key.split("\u0000");
    return { stage, mark, count: counts.get(key) };
  });
}
