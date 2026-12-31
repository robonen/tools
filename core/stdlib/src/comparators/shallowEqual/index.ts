/**
 * Shallow element-wise equality for arrays.
 * Defaults to `Object.is`, or accepts a custom element comparator `eq`.
 * Useful with Vue's `computed((prev) => ...)` to preserve array identity.
 *
 * @since 0.2.0
 */
export function shallowEqualArray<T>(
  a: readonly T[] | undefined,
  b: readonly T[],
  eq: (x: T, y: T) => boolean = Object.is,
): boolean {
  if (a === b)
    return true;
  if (!a || a.length !== b.length)
    return false;
  for (let i = 0; i < a.length; i++) {
    if (!eq(a[i]!, b[i]!))
      return false;
  }
  return true;
}

/**
 * Shallow own-property equality for plain objects / records.
 * Uses `Object.hasOwn` so inherited prototype keys never false-match.
 * Defaults to `Object.is`, or accepts a custom value comparator `eq`.
 *
 * @since 0.2.0
 */
export function shallowEqualRecord<V = unknown>(
  a: Readonly<Record<string, V>> | undefined,
  b: Readonly<Record<string, V>>,
  eq: (x: V, y: V) => boolean = Object.is,
): boolean {
  if (a === b)
    return true;
  if (!a)
    return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length)
    return false;
  for (let i = 0; i < keysA.length; i++) {
    const key = keysA[i]!;
    if (!Object.hasOwn(b, key) || !eq(a[key]!, b[key]!))
      return false;
  }
  return true;
}

/**
 * Shallow membership equality for `Set` instances.
 *
 * @since 0.2.0
 */
export function shallowEqualSet<T>(
  a: ReadonlySet<T> | undefined,
  b: ReadonlySet<T>,
): boolean {
  if (a === b)
    return true;
  if (!a || a.size !== b.size)
    return false;
  for (const item of b) {
    if (!a.has(item))
      return false;
  }
  return true;
}

/**
 * Shallow entry equality for `Map` instances.
 * Defaults to `Object.is`, or accepts a custom value comparator `eq`.
 *
 * @since 0.2.0
 */
export function shallowEqualMap<K, V>(
  a: ReadonlyMap<K, V> | undefined,
  b: ReadonlyMap<K, V>,
  eq: (x: V, y: V) => boolean = Object.is,
): boolean {
  if (a === b)
    return true;
  if (!a || a.size !== b.size)
    return false;
  for (const [key, value] of b) {
    if (!a.has(key) || !eq(a.get(key)!, value))
      return false;
  }
  return true;
}
