/**
 * Pure tree-flattening and hierarchy traversal helpers (zero Vue imports).
 */

export interface FlatItem<T = unknown> {
  /** Unique string key produced by `getKey(value)`. */
  key: string;
  /** Original node value. */
  value: T;
  /** 1-based depth — root-level items have `level: 1`. */
  level: number;
  /** Whether the node has a non-empty children array. */
  hasChildren: boolean;
  /** Key of the parent node, or `undefined` at level 1. */
  parentKey?: string;
  /** Number of siblings in the same group (`aria-setsize`). */
  setSize: number;
  /** 1-based index within the sibling group (`aria-posinset`). */
  posInSet: number;
}

/**
 * Iterative depth-first pre-order flattening of visible tree items honoring
 * `expandedKeys`. Collapsed subtrees are skipped without recursion.
 */
export function flattenVisible<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  getChildren: (item: T) => readonly T[] | undefined | null,
  expandedKeys: ReadonlySet<string>,
): Array<FlatItem<T>> {
  const out: Array<FlatItem<T>> = [];
  if (items.length === 0)
    return out;

  interface Frame {
    nodes: readonly T[];
    index: number;
    level: number;
    parentKey?: string;
  }

  const stack: Frame[] = [{ nodes: items, index: 0, level: 1, parentKey: undefined }];

  while (stack.length > 0) {
    const frame = stack.at(-1)!;
    if (frame.index >= frame.nodes.length) {
      stack.pop();
      continue;
    }

    const node = frame.nodes[frame.index]!;
    const posInSet = frame.index + 1;
    frame.index += 1;

    const key = getKey(node);
    const children = getChildren(node);
    const hasChildren = Array.isArray(children) && children.length > 0;

    out.push({
      key,
      value: node,
      level: frame.level,
      hasChildren,
      parentKey: frame.parentKey,
      setSize: frame.nodes.length,
      posInSet,
    });

    if (hasChildren && expandedKeys.has(key)) {
      stack.push({
        nodes: children,
        index: 0,
        level: frame.level + 1,
        parentKey: key,
      });
    }
  }

  return out;
}

/**
 * Iterative pre-order flattening of every node in `items` regardless of
 * expansion state.
 */
export function flattenAll<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  getChildren: (item: T) => readonly T[] | undefined | null,
): Array<{ key: string; value: T; parentKey?: string }> {
  const out: Array<{ key: string; value: T; parentKey?: string }> = [];
  if (items.length === 0)
    return out;

  interface Frame {
    nodes: readonly T[];
    index: number;
    parentKey?: string;
  }

  const stack: Frame[] = [{ nodes: items, index: 0, parentKey: undefined }];

  while (stack.length > 0) {
    const frame = stack.at(-1)!;
    if (frame.index >= frame.nodes.length) {
      stack.pop();
      continue;
    }

    const node = frame.nodes[frame.index]!;
    frame.index += 1;

    const key = getKey(node);
    out.push({ key, value: node, parentKey: frame.parentKey });

    const children = getChildren(node);
    if (Array.isArray(children) && children.length > 0)
      stack.push({ nodes: children, index: 0, parentKey: key });
  }

  return out;
}

/**
 * Iteratively collects keys of all direct and transitive descendants of `value`
 * (excluding `value` itself).
 */
export function collectDescendantKeys<T>(
  value: T,
  getKey: (item: T) => string,
  getChildren: (item: T) => readonly T[] | undefined | null,
): string[] {
  const out: string[] = [];
  const first = getChildren(value);
  if (!first || first.length === 0)
    return out;

  const stack: Array<readonly T[]> = [first];
  while (stack.length > 0) {
    const nodes = stack.pop()!;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]!;
      out.push(getKey(node));
      const ch = getChildren(node);
      if (Array.isArray(ch) && ch.length > 0)
        stack.push(ch);
    }
  }

  return out;
}

/**
 * Returns the contiguous slice of `keys` between `start` and `end` (inclusive),
 * regardless of order, or `[]` when either bound is absent.
 */
export function keysBetween(
  keys: readonly string[],
  start: string,
  end: string,
): string[] {
  const startIndex = keys.indexOf(start);
  const endIndex = keys.indexOf(end);
  if (startIndex === -1 || endIndex === -1)
    return [];
  const min = Math.min(startIndex, endIndex);
  const max = Math.max(startIndex, endIndex);
  return keys.slice(min, max + 1);
}
