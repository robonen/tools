// Character kinds that word splitting looks at.
const OTHER = 0;
const LOWER = 1;
const UPPER = 2;
const DIGIT = 3;

// Kinds of ASCII characters, looked up rather than tested.
const ASCII = new Uint8Array(128);

for (let code = 48; code <= 57; code++)
  ASCII[code] = DIGIT;

for (let code = 65; code <= 90; code++) {
  ASCII[code] = UPPER;
  ASCII[code + 32] = LOWER;
}

const LETTER_OR_NUMBER = /[\p{L}\p{N}\p{M}]/u;

function kindOf(text: string, i: number): number {
  const code = text.charCodeAt(i);

  if (code < 128)
    return ASCII[code]!;

  // Half of an astral character (math letters, emoji): kept, as a caseless letter.
  if (code >= 0xD800 && code <= 0xDFFF)
    return LOWER;

  const char = text[i]!;
  const lower = char.toLowerCase();

  if (lower !== char.toUpperCase())
    return char === lower ? LOWER : UPPER;

  // Caseless letters (CJK, Arabic) and non-ASCII digits join words like lowercase.
  return LETTER_OR_NUMBER.test(char) ? LOWER : OTHER;
}

/**
 * Calls `visit` with the bounds of each word of `text`, in order.
 */
function scanWords(text: string, visit: (start: number, end: number) => void): void {
  let start = -1;
  let previous = OTHER;
  // The kind of the last letter of the current word, OTHER before one.
  let letter = OTHER;

  for (let i = 0; i < text.length; i++) {
    const kind = kindOf(text, i);

    if (kind === OTHER) {
      if (start !== -1)
        visit(start, i);

      start = -1;
    }
    else if (start === -1) {
      start = i;
      letter = OTHER;
    }
    else if (kind === UPPER && startsWord(text, i, previous, letter)) {
      visit(start, i);
      start = i;
      letter = OTHER;
    }

    if (kind === LOWER || kind === UPPER)
      letter = kind;

    previous = kind;
  }

  if (start !== -1)
    visit(start, text.length);
}

/**
 * Whether the capital at `i` starts a word: after a lowercase letter
 * (`fooBar`); ending a run of capitals before a lowercase letter (`XMLHttp`);
 * after digits, unless they sit in a run of capitals (`v2Beta`, `HTML5Parser`,
 * but `BC0CB`).
 */
function startsWord(text: string, i: number, previous: number, letter: number): boolean {
  if (previous === LOWER)
    return true;

  const nextIsLower = i + 1 < text.length && kindOf(text, i + 1) === LOWER;

  if (previous === UPPER)
    return nextIsLower;

  return letter !== UPPER || nextIsLower;
}

/**
 * Joins the words of `text` with `separator`, lowercased; with `capitals`,
 * each word from the `capitals`-th on starts with a capital letter.
 */
function joinWords(text: string, separator: string, capitals: number): string {
  let result = '';
  let index = 0;

  scanWords(text, (start, end) => {
    const word = text.slice(start, end).toLowerCase();

    if (index > 0)
      result += separator;

    result += index >= capitals ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    index++;
  });

  return result;
}

/**
 * @name words
 * @category Text
 * @description Splits a string into its words. Anything but letters and
 * digits separates words, and so does a change of case: `fooBar` is `foo`,
 * `Bar`; `XMLHttpRequest` is `XML`, `Http`, `Request`. Digits stay with the
 * word before them (`v2`, `2nd`); a capital after them starts a new word
 * unless it goes on a run of capitals (`HTML5Parser` is two words, `BC0CB` one).
 * Letters of any script count, caseless ones (`中文`) included.
 *
 * @param {string} text - The text to split
 * @returns {string[]} The words, in their original case
 *
 * @example
 * words('fooBar_baz-QUX'); // ['foo', 'Bar', 'baz', 'QUX']
 * words('XMLHttpRequest'); // ['XML', 'Http', 'Request']
 * words('v2Beta release'); // ['v2', 'Beta', 'release']
 *
 * @since 0.0.13
 */
export function words(text: string): string[] {
  const result: string[] = [];

  scanWords(text, (start, end) => result.push(text.slice(start, end)));

  return result;
}

/**
 * @name camelCase
 * @category Text
 * @description Converts a string to camelCase, splitting it as {@link words} does.
 *
 * @param {string} text - The text to convert
 * @returns {string} The text in camelCase
 *
 * @example
 * camelCase('foo-bar baz'); // 'fooBarBaz'
 * camelCase('XMLHttpRequest'); // 'xmlHttpRequest'
 *
 * @since 0.0.13
 */
export function camelCase(text: string): string {
  return joinWords(text, '', 1);
}

/**
 * @name pascalCase
 * @category Text
 * @description Converts a string to PascalCase, splitting it as {@link words} does.
 *
 * @param {string} text - The text to convert
 * @returns {string} The text in PascalCase
 *
 * @example
 * pascalCase('foo-bar baz'); // 'FooBarBaz'
 *
 * @since 0.0.13
 */
export function pascalCase(text: string): string {
  return joinWords(text, '', 0);
}

/**
 * @name kebabCase
 * @category Text
 * @description Converts a string to kebab-case, splitting it as {@link words} does.
 *
 * @param {string} text - The text to convert
 * @returns {string} The text in kebab-case
 *
 * @example
 * kebabCase('fooBar baz'); // 'foo-bar-baz'
 * kebabCase('XMLHttpRequest'); // 'xml-http-request'
 *
 * @since 0.0.13
 */
export function kebabCase(text: string): string {
  return joinWords(text, '-', Infinity);
}

/**
 * @name snakeCase
 * @category Text
 * @description Converts a string to snake_case, splitting it as {@link words} does.
 *
 * @param {string} text - The text to convert
 * @returns {string} The text in snake_case
 *
 * @example
 * snakeCase('fooBar baz'); // 'foo_bar_baz'
 *
 * @since 0.0.13
 */
export function snakeCase(text: string): string {
  return joinWords(text, '_', Infinity);
}

/**
 * @name capitalize
 * @category Text
 * @description Uppercases the first character of a string and leaves the rest
 * as it is, as the `Capitalize` type does.
 *
 * @param {string} text - The text to capitalize
 * @returns {string} The text with a capital first character
 *
 * @example
 * capitalize('strict'); // 'Strict'
 * capitalize('fooBar'); // 'FooBar'
 *
 * @since 0.0.13
 */
export function capitalize<T extends string>(text: T): Capitalize<T> {
  return (text.charAt(0).toUpperCase() + text.slice(1)) as Capitalize<T>;
}
