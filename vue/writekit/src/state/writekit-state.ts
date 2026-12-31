import type { Marks, Selection, WritekitDocument } from '../model';
import { caret, createDoc, createNode, firstBlock, nodeSelection } from '../model';
import type { Registry } from '../registry';
import type { Schema } from '../schema';
import { normalizeDocument } from '../schema';

/** Immutable snapshot of everything the writekit renders and commands read. */
export interface WritekitState {
  readonly doc: WritekitDocument;
  readonly selection: Selection;
  readonly schema: Schema;
  readonly registry: Registry;
  /** Marks to apply to the next typed character (toggle-before-type). */
  readonly storedMarks: Marks | null;
}

export interface CreateWritekitStateOptions {
  readonly registry: Registry;
  readonly doc?: WritekitDocument;
  readonly selection?: Selection;
}

function defaultBlockType(registry: Registry): string | undefined {
  if (registry.hasBlock('paragraph'))
    return 'paragraph';

  for (const def of registry.listBlocks()) {
    if (def.spec.content.kind === 'text')
      return def.type;
  }

  return registry.listBlocks()[0]?.type;
}

/**
 * Build the initial writekit state: normalize the document against the schema and
 * ensure it has at least one editable block to place the caret in.
 */
export function createWritekitState(options: CreateWritekitStateOptions): WritekitState {
  const { registry } = options;
  const schema = registry.schema;

  let doc = normalizeDocument(options.doc ?? createDoc(), schema);

  if (doc.content.length === 0) {
    const type = defaultBlockType(registry);
    if (type)
      doc = createDoc([createNode(type, { attrs: schema.defaultAttrs(type) })]);
  }

  const first = firstBlock(doc);
  const defaultSel = first
    ? (schema.nodeSpec(first.type)?.content.kind === 'text' ? caret(first.id, 0) : nodeSelection([first.id]))
    : nodeSelection([]);
  const selection = options.selection ?? defaultSel;

  return { doc, selection, schema, registry, storedMarks: null };
}
