/**
 * Whether a text is an http or https url, as a listening page
 * takes the address of its project and of its voice.
 * @module lib/http-url
 *
 * Fit: `lib/settings-schema.js` names it as the format `http-url`, which
 * the kind of value `url` takes. It is a copy of crypto-price-fetchers'
 * `lib/http-url.js`, kept here so the package installs none of that
 * library's own dependencies
 * ([Its Dependencies](../docs/publishing-to-npm.md#its-dependencies)).
 */

/**
 * Whether a text is an http or https url.
 *
 * @param {*} text - The text
 * @returns {boolean} Whether it is a url whose scheme is http or https
 */
export function isHttpUrl(text) {
  return (
    typeof text === "string" &&
    URL.canParse(text) &&
    /^https?:$/.test(new URL(text).protocol)
  );
}
