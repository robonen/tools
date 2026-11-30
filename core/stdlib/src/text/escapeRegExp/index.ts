// The RegExp syntax characters: `\` before any of them is valid in every flag
// mode, `u` and `v` included, where escaping anything else (`-`) is an error.
const SPECIAL = new Uint8Array(128);

for (const char of '\\^$.*+?()[]{}|')
  SPECIAL[char.charCodeAt(0)] = 1;

/**
 * @name escapeRegExp
 * @category Text
 * @description Escapes the RegExp syntax characters in a string
 * (`\ ^ $ . * + ? ( ) [ ] { } |`), so it matches itself literally inside a
 * pattern, also one with the `u` or `v` flag. A string with nothing to escape
 * is returned as is, without a copy.
 *
 * @param {string} text - The text to match literally
 * @returns {string} The escaped text
 *
 * @example
 * escapeRegExp('1.5 * (2 + 3)'); // '1\\.5 \\* \\(2 \\+ 3\\)'
 * new RegExp(`^${escapeRegExp(separator)}\\d+$`);
 *
 * @since 0.0.13
 */
export function escapeRegExp(text: string): string {
  let result = '';
  let last = 0;

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);

    if (code < 128 && SPECIAL[code] === 1) {
      result += `${text.slice(last, i)}\\${text[i]}`;
      last = i + 1;
    }
  }

  return last === 0 ? text : result + text.slice(last);
}
