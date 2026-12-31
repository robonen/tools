import { clamp } from '@robonen/stdlib';
import type { Attrs, Inline, Mark, Marks, Node, Position, Selection, WritekitDocument } from '../model';
import { blockById, blockIndex, caret, createId, diffInline, firstBlock, inlineEq, inlineLength, nodeInline, nodeSelection } from '../model';
import type { Schema } from '../schema';
import { filterInlineMarks } from '../schema';
import type { WritekitState } from './writekit-state';
import type { Step } from './step';
import { applyStep } from './step';

/**
 * A mutable builder that accumulates atomic {@link Step}s over a working copy of
 * the document. Each builder method applies its step immediately (so later
 * builders see prior effects) and records the exact inverse for undo. Dispatch
 * turns the finished transaction into a new {@link WritekitState}.
 */
export class Transaction {
  readonly before: WritekitState;
  readonly steps: Step[] = [];
  /** Inverse of each step, in application order (reversed when undoing). */
  readonly inverted: Step[] = [];
  readonly meta = new Map<string, unknown>();
  /** Working document after the steps applied so far. */
  doc: WritekitDocument;
  /** Selection to apply after this transaction. */
  selection: Selection;
  /** `undefined` = leave stored marks to default handling; otherwise set them. */
  storedMarks: Marks | null | undefined = undefined;
  /** Id of the block created by the most recent {@link splitBlock}. */
  lastSplitId: string | undefined;

  private readonly schema: Schema;

  constructor(state: WritekitState) {
    this.before = state;
    this.doc = state.doc;
    this.selection = state.selection;
    this.schema = state.schema;
  }

  /** Apply a raw step (also used by undo/redo to replay stored steps). */
  step(step: Step): this {
    const result = applyStep(this.doc, step, this.schema);
    this.doc = result.doc;
    this.steps.push(step);
    this.inverted.push(result.inverted);
    return this;
  }

  insertText(pos: Position, text: string, marks: Marks = []): this {
    return this.step({ type: 'insertInline', blockId: pos.blockId, offset: pos.offset, content: text ? [{ text, marks }] : [] });
  }

  insertInline(pos: Position, content: Inline): this {
    return this.step({ type: 'insertInline', blockId: pos.blockId, offset: pos.offset, content });
  }

  deleteText(blockId: string, from: number, to: number): this {
    return this.step({ type: 'deleteText', blockId, from, to });
  }

  replaceInline(blockId: string, from: number, to: number, content: Inline): this {
    return this.step({ type: 'replaceInline', blockId, from, to, content });
  }

  /**
   * Sync a block's inline content via minimal diff steps (used by the input
   * flush path). Emits `insertInline` / `deleteText` / `replaceInline` over only
   * the changed span so undo history and CRDT ops stay O(Δ) instead of O(M).
   */
  setBlockContent(blockId: string, content: Inline): this {
    const block = blockById(this.doc, blockId);
    if (!block)
      return this;

    const diff = diffInline(nodeInline(block), content);
    if (!diff)
      return this;

    if (diff.from === diff.to)
      return this.step({ type: 'insertInline', blockId, offset: diff.from, content: diff.content });
    if (diff.content.length === 0)
      return this.step({ type: 'deleteText', blockId, from: diff.from, to: diff.to });
    return this.step({ type: 'replaceInline', blockId, from: diff.from, to: diff.to, content: diff.content });
  }

  addMark(blockId: string, from: number, to: number, mark: Mark): this {
    return this.step({ type: 'addMark', blockId, from, to, mark });
  }

  removeMark(blockId: string, from: number, to: number, mark: Mark): this {
    return this.step({ type: 'removeMark', blockId, from, to, mark });
  }

  /** Merge `attrs` into the block's existing attrs. */
  setAttrs(blockId: string, attrs: Attrs): this {
    const block = blockById(this.doc, blockId);
    return this.step({ type: 'setAttrs', blockId, attrs: { ...(block?.attrs ?? {}), ...attrs } });
  }

  /**
   * Convert a block to another type, preserving its inline content — minus the
   * marks the new type forbids (prose turned into a code block sheds its bold),
   * recorded as a second step so undo restores them exactly.
   */
  setBlockType(blockId: string, type: string, attrs?: Attrs): this {
    this.step({ type: 'setType', blockId, blockType: type, attrs: attrs ?? this.schema.defaultAttrs(type) });

    const block = blockById(this.doc, blockId);
    const spec = this.schema.nodeSpec(type);

    if (block && spec?.content.kind === 'text') {
      const inline = nodeInline(block);
      const kept = filterInlineMarks(inline, spec, this.schema);
      if (!inlineEq(inline, kept))
        this.step({ type: 'replaceInline', blockId, from: 0, to: inlineLength(inline), content: kept });
    }

    return this;
  }

  splitBlock(pos: Position, newType?: string, newAttrs?: Attrs, newId: string = createId()): this {
    this.lastSplitId = newId;
    return this.step({ type: 'splitBlock', blockId: pos.blockId, offset: pos.offset, newId, newType, newAttrs });
  }

  mergeBlock(blockId: string, intoId: string): this {
    return this.step({ type: 'mergeBlock', blockId, intoId });
  }

  insertBlock(node: Node, index: number): this {
    return this.step({ type: 'insertBlock', node, index });
  }

  removeBlock(blockId: string): this {
    return this.step({ type: 'removeBlock', blockId });
  }

  moveBlock(blockId: string, toIndex: number): this {
    return this.step({ type: 'moveBlock', blockId, toIndex });
  }

  /** Replace the whole document (used to apply a remote CRDT snapshot). */
  setDoc(doc: WritekitDocument): this {
    return this.step({ type: 'setDoc', doc });
  }

  setSelection(selection: Selection): this {
    this.selection = selection;
    return this;
  }

  setStoredMarks(marks: Marks | null): this {
    this.storedMarks = marks;
    return this;
  }

  setMeta(key: string, value: unknown): this {
    this.meta.set(key, value);
    return this;
  }

  getMeta(key: string): unknown {
    return this.meta.get(key);
  }
}

/** Start a transaction from the current writekit state. */
export function createTransaction(state: WritekitState): Transaction {
  return new Transaction(state);
}

function clampPoint(point: Position, doc: WritekitDocument): Position | null {
  const block = blockById(doc, point.blockId);

  if (!block)
    return null;

  const length = inlineLength(nodeInline(block));
  return { blockId: point.blockId, offset: clamp(point.offset, 0, length) };
}

function defaultSelectionFor(doc: WritekitDocument, schema: Schema, fallback: Selection): Selection {
  const first = firstBlock(doc);
  if (!first)
    return fallback;
  return schema.nodeSpec(first.type)?.content.kind === 'text' ? caret(first.id, 0) : nodeSelection([first.id]);
}

function clampSelection(selection: Selection, doc: WritekitDocument, schema: Schema): Selection {
  if (selection.kind === 'node') {
    if (selection.ids.length === 0)
      return selection;
    let allPresent = true;
    for (let i = 0; i < selection.ids.length; i++) {
      if (blockIndex(doc, selection.ids[i]!) === -1) {
        allPresent = false;
        break;
      }
    }
    if (allPresent)
      return selection;
    const surviving = selection.ids.filter(id => blockIndex(doc, id) !== -1);
    return surviving.length > 0 ? nodeSelection(surviving) : defaultSelectionFor(doc, schema, nodeSelection([]));
  }

  const collapsed = selection.anchor.blockId === selection.focus.blockId && selection.anchor.offset === selection.focus.offset;
  const anchor = clampPoint(selection.anchor, doc);
  const focus = collapsed ? anchor : clampPoint(selection.focus, doc);

  if (!anchor || !focus)
    return defaultSelectionFor(doc, schema, selection);

  if (anchor.offset === selection.anchor.offset && focus.offset === selection.focus.offset)
    return selection;

  return { kind: 'text', anchor, focus };
}

/**
 * Produce the next writekit state from a transaction. Stored marks are kept when
 * explicitly set, cleared on any content change, and otherwise preserved.
 */
export function applyTransaction(state: WritekitState, tr: Transaction): WritekitState {
  const storedMarks = tr.storedMarks !== undefined
    ? tr.storedMarks
    : (tr.steps.length > 0 ? null : state.storedMarks);

  return {
    ...state,
    doc: tr.doc,
    selection: clampSelection(tr.selection, tr.doc, state.schema),
    storedMarks,
  };
}
