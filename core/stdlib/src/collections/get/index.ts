import { parsePath } from '../path';

/**
 * The value at key `K` of a non-array value `O` (an object, class instance,
 * interface or primitive), or `never` when `O` has no such key. A numeric
 * segment also reads a numeric index signature: `'0'` on `Record<number, T>`.
 */
export type ExtractFromObject<O, K extends string>
  = K extends keyof O
    ? O[K]
    : K extends `${infer N extends number}`
      ? N extends keyof O
        ? O[N]
        : never
      : never;

/**
 * The value at key `K` of an array or tuple `A`. A tuple index resolves the
 * exact element; any other numeric index widens the element with `undefined`
 * (out of range for a tuple is just `undefined`). Members like `length` resolve
 * too; any other key is `never`.
 */
export type ExtractFromArray<A extends readonly unknown[], K extends string>
  = K extends keyof A
    ? A[K]
    : K extends `${number}`
      ? number extends A['length']
        ? A[number] | undefined
        : undefined
      : never;

/**
 * One path step on `O`, distributed over a union: `null` / `undefined` stop
 * the walk with `undefined`, as `get` does at runtime.
 */
type ExtractStep<O, K extends string>
  = O extends null | undefined
    ? undefined
    : O extends readonly unknown[]
      ? ExtractFromArray<O, K>
      : ExtractFromObject<O, K>;

/**
 * The value at the path `K` (an array of keys) of `O`. Resolves to `unknown`
 * when `O` is `any` / `unknown` or a segment is a wide `string` that may name
 * any key, e.g. from a path typed `string` or `` `user.${string}` ``.
 */
export type ExtractFromCollection<O, K>
  = unknown extends O
    ? unknown
    : K extends [infer Key extends string, ...infer Rest]
      ? string extends Key
        ? unknown
        : ExtractFromCollection<ExtractStep<O, Key>, Rest>
      : O;

/**
 * Splits a dot-separated path into its segments, like `path.split('.')`.
 * Unlike `Path`, a wide part stays a `string` segment: `` `a.${string}` ``
 * splits to `['a', string]`, and `string` to `[string]`.
 */
type SplitPath<K extends string, Acc extends string[] = []>
  = K extends `${infer Head}.${infer Rest}`
    ? SplitPath<Rest, [...Acc, Head]>
    : [...Acc, K];

/**
 * The value at the dot-separated path `K` of `O`.
 *
 * @example
 * type Name = Get<{ user: { name: string } }, 'user.name'>; // string
 * type City = Get<{ user?: { city: string } }, 'user.city'>; // string | undefined
 * type Any = Get<{ user: { name: string } }, string>; // unknown
 */
export type Get<O, K>
  = K extends string
    // A `string` path resolves without looking at `O`, so it stays `unknown`
    // even for a generic `O` that TypeScript can't evaluate yet.
    ? string extends K
      ? unknown
      : ExtractFromCollection<O, SplitPath<K>>
    : never;

/**
 * @name get
 * @category Collections
 * @description Safely read a deeply nested value by a dot-separated path.
 * Each segment is a property key or array index; reading stops with
 * `undefined` at the first `null` or `undefined`. Works on any value: objects,
 * arrays, class instances and primitives (`'name.length'`). Parsed paths are
 * cached, so a repeated path costs only its property reads.
 *
 * @param {unknown} obj - The source value
 * @param {string} path - Dot-separated path, e.g. `'user.addresses.0.street'`. An empty path reads the `''` key
 * @returns {Get<O, K> | undefined} The resolved value, or `undefined` if any segment is missing
 *
 * @example
 * get({ user: { name: 'John' } }, 'user.name'); // 'John'
 * get({ items: [{ id: 1 }] }, 'items.0.id'); // 1
 * get({ a: 1 }, 'a.b.c'); // undefined
 * get({ name: 'John' }, 'name.length'); // 4
 *
 * @since 0.0.4
 */
export function get<O, K extends string>(obj: O, path: K): Get<O, K> | undefined {
  if (obj === null || obj === undefined)
    return undefined;

  // A path without dots is a single key: no parsing, no cache entry.
  if (!path.includes('.'))
    return (obj as Record<string, unknown>)[path] as Get<O, K> | undefined;

  const keys = parsePath(path);
  let value: unknown = obj;

  for (let i = 0, len = keys.length; i < len; i++) {
    if (value === null || value === undefined)
      return undefined;

    value = (value as Record<string, unknown>)[keys[i]!];
  }

  return value as Get<O, K> | undefined;
}
