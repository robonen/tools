import type { Get } from '../get';
import { parsePath } from '../path';

/**
 * The value `set` accepts at path `K` of `O`: the type already there, or
 * `unknown` when the path is new to `O` or too wide to resolve.
 *
 * @example
 * type Name = SetValue<{ user: { name: string } }, 'user.name'>; // string
 * type New = SetValue<{ user: { name: string } }, 'user.age'>; // unknown
 */
export type SetValue<O, K extends string> = [Get<O, K>] extends [never] ? unknown : Get<O, K>;

/**
 * Whether a key could reach a shared prototype: `__proto__` directly, or
 * `constructor.prototype` from any object.
 */
function isUnsafeKey(key: string): boolean {
  return key === '__proto__' || key === 'constructor' || key === 'prototype';
}

/**
 * Whether a key is a canonical array index (`'0'`, `'12'`; not `'01'`, `''`).
 */
function isIndex(key: string): boolean {
  const length = key.length;

  // Char code 48 is '0': a leading zero isn't an index unless the key is '0'.
  if (length === 0 || (length > 1 && key.charCodeAt(0) === 48))
    return false;

  for (let i = 0; i < length; i++) {
    const code = key.charCodeAt(i);

    if (code < 48 || code > 57)
      return false;
  }

  return true;
}

/**
 * @name set
 * @category Collections
 * @description Write a deeply nested value into a collection by a dot-separated path,
 * creating any missing intermediate containers along the way: an array when the next
 * segment is an index (`'0'`, not `'01'`), otherwise an object. A primitive in the way
 * is replaced; objects, arrays and functions are written into. Mutates and returns the
 * original collection. A path with a `__proto__`, `constructor` or `prototype` segment
 * is ignored, so a path from user input can't pollute prototypes.
 *
 * @param {object} obj - The target object or array (mutated in place)
 * @param {string} path - Dot-separated path, e.g. `'user.addresses.0.street'`. An empty path writes the `''` key, as `get` reads it
 * @param {unknown} value - The value to assign; type-checked against the path when `obj` already types it
 * @returns {object} The same `obj`, for chaining
 *
 * @example
 * set({ user: { name: 'John' } }, 'user.name', 'Jane'); // { user: { name: 'Jane' } }
 * set({}, 'items.0.id', 1); // { items: [{ id: 1 }] }
 * set({}, '__proto__.polluted', true); // {} — ignored
 *
 * @since 0.0.10
 */
export function set<O extends object, K extends string>(obj: O, path: K, value: NoInfer<SetValue<O, K>>): O {
  // A path without dots is a single key: no parsing, no cache entry.
  if (!path.includes('.')) {
    if (!isUnsafeKey(path))
      (obj as Record<string, unknown>)[path] = value;

    return obj;
  }

  const keys = parsePath(path);
  const last = keys.length - 1;

  // Checked up front so a rejected path leaves no half-created containers.
  for (let i = 0; i <= last; i++) {
    if (isUnsafeKey(keys[i]!))
      return obj;
  }

  let current = obj as Record<string, unknown>;

  for (let i = 0; i < last; i++) {
    const key = keys[i]!;
    let next = current[key];

    if (next === null || (typeof next !== 'object' && typeof next !== 'function')) {
      next = isIndex(keys[i + 1]!) ? [] : {};
      current[key] = next;
    }

    current = next as Record<string, unknown>;
  }

  current[keys[last]!] = value;

  return obj;
}
