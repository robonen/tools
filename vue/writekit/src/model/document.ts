import type { Node } from './node';

/**
 * The writekit document: an ordered list of top-level blocks. Default blocks are
 * flat (lists use indent attributes, not nesting), so document helpers operate
 * on the top-level array.
 */
export interface WritekitDocument {
  readonly type: 'doc';
  readonly content: readonly Node[];
}

const indexCache = new WeakMap<readonly Node[], Map<string, number>>();

function indexMapOf(content: readonly Node[]): Map<string, number> {
  let map = indexCache.get(content);
  if (!map) {
    map = new Map();
    for (let i = 0; i < content.length; i++)
      map.set(content[i]!.id, i);
    indexCache.set(content, map);
  }
  return map;
}

/** Construct a document from blocks. */
export function createDoc(content: readonly Node[] = []): WritekitDocument {
  return { type: 'doc', content };
}

/** Index of a block by id, or `-1` if absent (O(1) cached per block array). */
export function blockIndex(doc: WritekitDocument, id: string): number {
  const { content } = doc;
  if (content.length <= 8) {
    for (let i = 0; i < content.length; i++) {
      if (content[i]!.id === id)
        return i;
    }
    return -1;
  }
  return indexMapOf(content).get(id) ?? -1;
}

/** A block and its index, or `null` if absent. */
export function findBlock(doc: WritekitDocument, id: string): { node: Node; index: number } | null {
  const index = blockIndex(doc, id);
  return index === -1 ? null : { node: doc.content[index]!, index };
}

/** A block by id, or `null`. */
export function blockById(doc: WritekitDocument, id: string): Node | null {
  const index = blockIndex(doc, id);
  return index === -1 ? null : doc.content[index]!;
}

/** The block before `id` in document order, or `null`. */
export function previousBlock(doc: WritekitDocument, id: string): Node | null {
  const index = blockIndex(doc, id);
  return index > 0 ? doc.content[index - 1]! : null;
}

/** The block after `id` in document order, or `null`. */
export function nextBlock(doc: WritekitDocument, id: string): Node | null {
  const index = blockIndex(doc, id);
  return index !== -1 && index < doc.content.length - 1 ? doc.content[index + 1]! : null;
}

/** First block, or `null` for an empty document. */
export function firstBlock(doc: WritekitDocument): Node | null {
  return doc.content[0] ?? null;
}

/** Last block, or `null` for an empty document. */
export function lastBlock(doc: WritekitDocument): Node | null {
  return doc.content[doc.content.length - 1] ?? null;
}

/**
 * The block order after moving `ids` (in document order) to sit before the
 * block currently at `toIndex`; `content.length` means the end. What a drop
 * and `moveBlocks` agree on, so the indicator never promises a move the
 * command would refuse.
 */
export function moveBefore(content: readonly Node[], ids: readonly string[], toIndex: number): readonly Node[] {
  const movingSet = new Set(ids);
  const moving: Node[] = [];
  const rest: Node[] = [];
  let insertAt = -1;

  for (let i = 0; i < content.length; i++) {
    const block = content[i]!;
    if (movingSet.has(block.id)) {
      moving.push(block);
    }
    else {
      if (insertAt === -1 && i >= toIndex)
        insertAt = rest.length;
      rest.push(block);
    }
  }

  const at = insertAt === -1 ? rest.length : insertAt;
  return [...rest.slice(0, at), ...moving, ...rest.slice(at)];
}

/** Return a copy of `doc` with a different block list. */
export function replaceBlocks(doc: WritekitDocument, content: readonly Node[]): WritekitDocument {
  return { ...doc, content };
}
