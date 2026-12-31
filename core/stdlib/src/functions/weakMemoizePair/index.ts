/**
 * Memoizes a binary combiner over two object/function identities using nested
 * `WeakMap`s, so repeated combinations of the same pair `(a, b)` return the
 * exact same result without preventing garbage collection.
 *
 * Ideal for stabilizing chained event handlers and combined template refs in
 * reactive computeds (`computed((prev) => ...)`).
 *
 * @since 0.2.0
 */
export function weakMemoizePair<A extends object, B extends object, R>(
  combine: (a: A, b: B) => R,
): (a: A, b: B) => R {
  const outer = new WeakMap<A, WeakMap<B, R>>();

  return (a: A, b: B): R => {
    let inner = outer.get(a);
    if (inner) {
      if (inner.has(b))
        return inner.get(b)!;
    }
    else {
      inner = new WeakMap<B, R>();
      outer.set(a, inner);
    }

    const result = combine(a, b);
    inner.set(b, result);
    return result;
  };
}
