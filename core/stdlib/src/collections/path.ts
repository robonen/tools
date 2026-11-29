// Internal path parsing shared by `get` and `set`; not part of the public API.

// Split paths keyed by path string. Split keys are internalized by V8 on their
// first property lookup, so a repeated path reads and writes properties without
// hashing freshly sliced strings: the bulk of a nested lookup's cost. Cleared
// when full, so an unbounded set of dynamic paths can't grow it forever.
const PATH_CACHE_LIMIT = 1024;
const pathCache = new Map<string, readonly string[]>();

/**
 * Splits a dot-separated path into its keys, like `path.split('.')`, cached.
 * The returned array is shared and must not be mutated.
 */
export function parsePath(path: string): readonly string[] {
  let keys = pathCache.get(path);

  if (keys === undefined) {
    if (pathCache.size >= PATH_CACHE_LIMIT)
      pathCache.clear();

    keys = path.split('.');
    pathCache.set(path, keys);
  }

  return keys;
}
