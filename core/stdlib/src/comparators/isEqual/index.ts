// Objects compared by identity only: their contents can't be read.
const OPAQUE = [WeakMap, WeakSet, WeakRef, Promise] as const;

// Prototypes of boxed primitives (`new Number(1)`, `Object(1n)`): compared by value.
const BOXED = new Set<unknown>([Number.prototype, String.prototype, Boolean.prototype, BigInt.prototype, Symbol.prototype]);

/**
 * Whether two numbers are equal, with `NaN` equal to itself and `0` to `-0`.
 */
function sameNumber(a: number, b: number): boolean {
  // eslint-disable-next-line no-self-compare -- `x !== x` is the cheapest NaN test
  return a === b || (a !== a && b !== b);
}

/**
 * Whether a prototype makes a plain object: `{}` and `Object.create(null)`
 * (as `groupBy` returns) compare as the same kind.
 */
function isPlainPrototype(proto: unknown): boolean {
  return proto === Object.prototype || proto === null;
}

/**
 * Compares the own enumerable string keys of two objects. Symbol keys are
 * skipped: reading them costs more than comparing a small object itself.
 */
function equalKeys(a: object, b: object, depth: number, stack: Stack): boolean {
  const aKeys = Object.keys(a);

  if (aKeys.length !== Object.keys(b).length)
    return false;

  for (let i = 0; i < aKeys.length; i++) {
    const key = aKeys[i]!;

    if (!Object.hasOwn(b, key) || !equals((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], depth, stack))
      return false;
  }

  return true;
}

/**
 * Compares the bytes of two buffer views (`DataView`) or buffers.
 */
function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length)
    return false;

  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i])
      return false;
  }

  return true;
}

/**
 * Compares two arrays element-wise.
 */
function equalArrays(a: readonly unknown[], b: readonly unknown[], depth: number, stack: Stack): boolean {
  if (a.length !== b.length)
    return false;

  for (let i = 0; i < a.length; i++) {
    if (!equals(a[i], b[i], depth, stack))
      return false;
  }

  return true;
}

/**
 * Compares two objects of the same prototype `proto`.
 */
function equalObjects(a: object, b: object, proto: unknown, depth: number, stack: Stack): boolean {
  // The common kinds first, without the type tests below.
  if (isPlainPrototype(proto))
    return equalKeys(a, b, depth, stack);

  if (Array.isArray(a))
    return equalArrays(a, b as unknown[], depth, stack);

  if (a instanceof Date)
    return sameNumber(a.getTime(), (b as Date).getTime());

  if (a instanceof RegExp)
    return a.source === (b as RegExp).source && a.flags === (b as RegExp).flags;

  if (a instanceof Map) {
    const other = b as Map<unknown, unknown>;

    if (a.size !== other.size)
      return false;

    // Keys match by identity (SameValueZero), as `Map` itself looks them up.
    for (const [key, value] of a) {
      if (!other.has(key) || !equals(value, other.get(key), depth, stack))
        return false;
    }

    return true;
  }

  if (a instanceof Set)
    return equalSets(a, b as Set<unknown>, depth, stack);

  if (ArrayBuffer.isView(a)) {
    if (a instanceof DataView)
      return equalBytes(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), new Uint8Array((b as DataView).buffer, (b as DataView).byteOffset, (b as DataView).byteLength));

    // A typed array: element-wise, so `NaN` and `-0` compare as numbers do.
    const x = a as unknown as ArrayLike<number>;
    const y = b as unknown as ArrayLike<number>;

    if (x.length !== y.length)
      return false;

    for (let i = 0; i < x.length; i++) {
      if (!sameNumber(x[i]!, y[i]!))
        return false;
    }

    return true;
  }

  if (a instanceof ArrayBuffer || (typeof SharedArrayBuffer !== 'undefined' && a instanceof SharedArrayBuffer))
    return equalBytes(new Uint8Array(a), new Uint8Array(b as ArrayBuffer));

  if (BOXED.has(proto))
    return equals(a.valueOf(), b.valueOf(), depth, stack);

  if (a instanceof Error) {
    const other = b as Error;

    // `message` and `cause` are own but not enumerable, so the keys miss them.
    if (a.name !== other.name || a.message !== other.message || !equals(a.cause, other.cause, depth, stack))
      return false;
  }
  else if (typeof URL !== 'undefined' && a instanceof URL) {
    return a.href === (b as URL).href;
  }
  else {
    for (const type of OPAQUE) {
      if (a instanceof type)
        return false;
    }
  }

  return equalKeys(a, b, depth, stack);
}

/**
 * Compares two sets: primitives by membership, objects by finding a deeply
 * equal, not yet matched member of `b` for each.
 */
function equalSets(a: Set<unknown>, b: Set<unknown>, depth: number, stack: Stack): boolean {
  if (a.size !== b.size)
    return false;

  let unmatched: unknown[] | undefined;

  for (const value of a) {
    if (b.has(value))
      continue;

    if (value === null || typeof value !== 'object')
      return false;

    // Deep matches only consider members of `b` that `a` lacks by identity.
    unmatched ??= [...b].filter(other => other !== null && typeof other === 'object' && !a.has(other));

    const index = unmatched.findIndex(other => equals(value, other, depth, stack));

    if (index === -1)
      return false;

    unmatched.splice(index, 1);
  }

  return true;
}

/**
 * Objects being compared on the current path, each with its counterpart.
 * Created only at `STACK_DEPTH`: an acyclic value rarely nests that deep, and a
 * cycle is still caught one lap later.
 */
type Stack = Map<object, object> | undefined;

const STACK_DEPTH = 32;

/**
 * The deep comparison. An object reached again through a cycle must meet the
 * same counterpart; a finished comparison leaves the stack, so a shared
 * reference can meet a different equal copy elsewhere.
 */
function equals(a: unknown, b: unknown, depth: number, stack: Stack): boolean {
  if (a === b)
    return true;

  if (typeof a === 'number' && typeof b === 'number')
    return sameNumber(a, b);

  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object')
    return false;

  const proto = Object.getPrototypeOf(a);
  const otherProto = Object.getPrototypeOf(b);

  if (proto !== otherProto && !(isPlainPrototype(proto) && isPlainPrototype(otherProto)))
    return false;

  if (depth < STACK_DEPTH)
    return equalObjects(a, b, proto, depth + 1, stack);

  stack ??= new Map();

  const paired = stack.get(a);

  if (paired !== undefined)
    return paired === b;

  stack.set(a, b);

  const result = equalObjects(a, b, proto, depth + 1, stack);

  stack.delete(a);

  return result;
}

/**
 * @name isEqual
 * @category Comparators
 * @description Deep structural equality between two values. Objects must share
 * a prototype to be equal (a plain object and `Object.create(null)` count as
 * one kind), then compare by type:
 * - arrays and typed arrays element-wise, `DataView` and `ArrayBuffer` byte-wise;
 * - `Map` by key identity and deep values, `Set` by deep members;
 * - `Date` by time, `RegExp` by source and flags, `URL` by `href`;
 * - boxed primitives by value, `Error` by name, message, cause and own keys;
 * - `WeakMap`, `WeakSet`, `WeakRef` and `Promise` by identity only;
 * - anything else by its own enumerable string keys; symbol keys are ignored.
 *
 * Numbers treat `NaN` as equal to itself and `0` as equal to `-0`. Circular
 * references are safe.
 *
 * @param {unknown} a - The first value
 * @param {unknown} b - The second value
 * @returns {boolean} `true` if the values are deeply equal
 *
 * @example
 * isEqual({ a: [1, 2] }, { a: [1, 2] }); // true
 * isEqual([1, { b: 2 }], [1, { b: 3 }]); // false
 * isEqual(Number.NaN, Number.NaN); // true
 * isEqual(new Set([{ id: 1 }]), new Set([{ id: 1 }])); // true
 *
 * @since 0.0.10
 */
export function isEqual(a: unknown, b: unknown): boolean {
  // Primitives never need the stack, so they allocate nothing.
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object')
    return a === b || (typeof a === 'number' && typeof b === 'number' && sameNumber(a, b));

  return equals(a, b, 0, undefined);
}
