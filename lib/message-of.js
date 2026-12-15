/**
 * The message of something thrown, for the lines a program prints.
 * @module lib/message-of
 *
 * What: `messageOf` gives the message of what a `catch` caught: an error's
 * message, or, for a thrown value that holds none, the value as text.
 *
 * How: it reads `message` from any object that holds one as a string,
 * rather than asking `instanceof Error`, so an error made in another
 * context, whose Error is not this context's, gives its message too.
 *
 * Fit: the fetch of the outside sources (`lib/fetch-outside-sources.js`)
 * writes what it catches through it. It is a copy of crypto-price-fetchers'
 * `lib/message-of.js`, kept here so the package installs none of that
 * library's own dependencies
 * ([Its Dependencies](../docs/publishing-to-npm.md#its-dependencies)).
 */

/**
 * The message of something thrown.
 *
 * @param {*} thrown - What was thrown
 * @returns {string} Its message, or, when it holds none, the thrown value as text
 */
export function messageOf(thrown) {
  if (
    thrown !== null &&
    typeof thrown === "object" &&
    typeof thrown.message === "string"
  )
    return thrown.message;
  return String(thrown);
}
