import type { Collection, Path, PathToPartialType, Stringable, Trim, UnionToIntersection } from '../../types';
import { get } from '../../collections';
import { isFunction } from '../../types';

/**
 * Type of a value that will be used to replace a placeholder in a template.
 */
export type TemplateValue = Stringable | string;

/**
 * Type of a fallback value when a template key is not found.
 */
export type TemplateFallback = string | ((key: string) => string);

/**
 * Shape of the `args` object accepted for a template string `T`.
 */
export type TemplateArgs<T extends string> = GenerateTypes<ExtractPlaceholders<T>, TemplateValue>;

/**
 * Renderer returned by {@link compileTemplate}.
 */
export type CompiledTemplate<T extends string> = <A extends TemplateArgs<T>>(args: A, fallback?: TemplateFallback) => string;

// Char code of '{'.
const OPEN = 123;

/**
 * Removes the placeholder syntax from a template string.
 *
 * @example
 * type Base = ClearPlaceholder<'{user.name}'>; // 'user.name'
 * type Unbalanced = ClearPlaceholder<'{user.name'>; // 'user.name'
 * type Spaces = ClearPlaceholder<'{ user.name }'>; // 'user.name'
 */
export type ClearPlaceholder<In extends string>
  = In extends `${string}{${infer Template}`
    ? ClearPlaceholder<Template>
    : In extends `${infer Template}}${string}`
      ? ClearPlaceholder<Template>
      : Trim<In>;

/**
 * The placeholder that `Before` (the text up to a `}`) ends with, or `never`
 * when it has no `{` or ends with one (an empty `{}` is literal text).
 */
type PlaceholderBefore<Before extends string>
  = Before extends `${string}{`
    ? never
    : Before extends `${string}{${infer Placeholder}`
      ? ClearPlaceholder<Placeholder>
      : never;

// Tail-recursive with an accumulator, so TypeScript allows ~1000 placeholders
// instead of failing with TS2589 at ~50.
type CollectPlaceholders<In extends string, Found extends string>
  = In extends `${infer Before}}${infer After}`
    ? CollectPlaceholders<After, Found | PlaceholderBefore<Before>>
    : Found;

/**
 * Extracts all placeholders from a template string.
 *
 * @example
 * type Base = ExtractPlaceholders<'Hello {user.name}, {user.addresses.0.street}'>; // 'user.name' | 'user.addresses.0.street'
 */
export type ExtractPlaceholders<In extends string> = CollectPlaceholders<In, never>;

/**
 * Generates a type for a template string with placeholders.
 *
 * @example
 * type Base = GenerateTypes<'Hello {user.name}, your address {user.addresses.0.street}'>; // { user: { name: string; addresses: { 0: { street: string; }; }; }; }
 * type WithTarget = GenerateTypes<'Hello {user.age}', number>; // { user: { age: number; }; }
 */
export type GenerateTypes<T extends string, Target = string>
  // No placeholders (T is never) → impose no shape on the args object.
  = [T] extends [never]
    ? Collection
    : UnionToIntersection<PathToPartialType<Path<T>, Target>>;

/**
 * Finds the next placeholder at or after `from` and returns the index of its
 * closing `}`, or -1 when there is none. Its opening `{` is
 * `template.lastIndexOf('{', close)`. Matches `/\{([^{}]+)\}/g`: in `{{a}`
 * the placeholder is `{a}`, and an empty `{}` is literal text.
 */
function findPlaceholderEnd(template: string, from: number): number {
  for (;;) {
    const open = template.indexOf('{', from);

    if (open === -1)
      return -1;

    const close = template.indexOf('}', open + 1);

    // No '}' after this '{' means no placeholder anywhere further on.
    if (close === -1)
      return -1;

    if (template.charCodeAt(close - 1) !== OPEN)
      return close;

    from = close + 1;
  }
}

/**
 * Whether a char can't be whitespace to `trim()`: anything at or below space,
 * or outside ASCII, might be.
 */
function isSolid(code: number): boolean {
  return code > 32 && code < 128;
}

/**
 * Trims a placeholder key only when an edge may be whitespace, so the common
 * `{name}` costs two char reads instead of a new string.
 */
function trimKey(key: string): string {
  return isSolid(key.charCodeAt(0)) && isSolid(key.charCodeAt(key.length - 1)) ? key : key.trim();
}

/**
 * Whether a resolved value is rendered. `null`, `undefined` and functions
 * (`{constructor}`, `{toString}` on any object) fall back instead.
 */
function isRenderable(value: unknown): boolean {
  return value !== null && value !== undefined && typeof value !== 'function';
}

function resolveFallback(key: string, fallback: TemplateFallback | undefined): string {
  if (isFunction<(key: string) => string>(fallback))
    return fallback(key);

  return fallback ?? '';
}

/**
 * @name templateObject
 * @category Text
 * @description Replace `{path}` placeholders in a template string with values
 * resolved from `args` by dot-path. Placeholder keys are inferred from the
 * template, so `args` is type-checked and auto-completed against them.
 * A placeholder resolving to `null`, `undefined` or a function falls back.
 * For a template rendered many times, {@link compileTemplate} parses it once.
 *
 * @param {string} template - Template string with `{path}` placeholders
 * @param {object} args - Source values, keyed by the placeholder paths
 * @param {string | ((key: string) => string)} [fallback] - Value (or factory, called with the trimmed key) used when a placeholder cannot be resolved; defaults to an empty string
 * @returns {string} The interpolated string
 *
 * @example
 * templateObject('Hello, {name}!', { name: 'John' }); // 'Hello, John!'
 * templateObject('Hi {user.addresses.0.city}', { user: { addresses: [{ city: 'NY' }] } }); // 'Hi NY'
 * templateObject('Hello, {name}!', {}, 'Guest'); // 'Hello, Guest!'
 * templateObject('Hello, {name}!', {}, key => `<${key}>`); // 'Hello, <name>!'
 *
 * @since 0.0.4
 */
export function templateObject<T extends string, A extends TemplateArgs<T>>(
  template: T,
  args: A,
  fallback?: TemplateFallback,
): string {
  let result = '';
  let last = 0;

  for (let close = findPlaceholderEnd(template, 0); close !== -1; close = findPlaceholderEnd(template, last)) {
    const open = template.lastIndexOf('{', close);
    const key = trimKey(template.slice(open + 1, close));
    // `get` caches the split path, which beats walking it in place here.
    const value = get(args, key);

    result += template.slice(last, open);
    result += isRenderable(value) ? String(value) : resolveFallback(key, fallback);
    last = close + 1;
  }

  return last === 0 ? template : result + template.slice(last);
}

/**
 * @name compileTemplate
 * @category Text
 * @description Parse a template string with `{path}` placeholders once and
 * return a renderer for it. Each render only walks the pre-split paths and
 * joins strings, which makes it several times faster than
 * {@link templateObject} for a template rendered many times.
 *
 * @param {string} template - Template string with `{path}` placeholders
 * @returns {CompiledTemplate} A function `(args, fallback?) => string` with the same semantics as `templateObject(template, args, fallback)`
 *
 * @example
 * const greet = compileTemplate('Hello, {user.name}!');
 * greet({ user: { name: 'John' } }); // 'Hello, John!'
 * greet({}, 'Guest'); // 'Hello, Guest!'
 * greet({}, key => `<${key}>`); // 'Hello, <user.name>!'
 *
 * @since 0.0.13
 */
export function compileTemplate<T extends string>(template: T): CompiledTemplate<T> {
  // `statics[i]` is the text before placeholder `i`; the last entry is the tail.
  const statics: string[] = [];
  const keys: string[] = [];
  const paths: string[][] = [];
  let last = 0;

  for (let close = findPlaceholderEnd(template, 0); close !== -1; close = findPlaceholderEnd(template, last)) {
    const open = template.lastIndexOf('{', close);
    const key = trimKey(template.slice(open + 1, close));

    statics.push(template.slice(last, open));
    keys.push(key);
    paths.push(key.split('.'));
    last = close + 1;
  }

  if (keys.length === 0)
    return () => template;

  statics.push(template.slice(last));

  const count = keys.length;

  return (args, fallback) => {
    let result = statics[0]!;

    for (let i = 0; i < count; i++) {
      const path = paths[i]!;
      let value: unknown = args;

      // Same walk as `get`, over segments split once at compile time.
      for (let j = 0, len = path.length; j < len && value !== null && value !== undefined; j++)
        value = (value as Record<string, unknown>)[path[j]!];

      result += isRenderable(value) ? String(value) : resolveFallback(keys[i]!, fallback);
      result += statics[i + 1]!;
    }

    return result;
  };
}
