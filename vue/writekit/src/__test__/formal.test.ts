import { verifyMachine } from '@robonen/vue-verify';
import { describe, expect, it } from 'vitest';
import {
  joinBackward,
  moveBlocks,
  setBlockType,
  splitBlock,
  toggleMark,
} from '../commands';
import {
  blockById,
  caret,
  createDoc,
  createNode,
  inlineLength,
  marksEq,
  nodeInline,
  nodeText,
  textSelection,
} from '../model';
import { createDefaultRegistry } from '../preset';
import { validateDocument } from '../schema';
import { createTransaction, createWritekit, createWritekitState } from '../state';

function snapshotDoc(w: ReturnType<typeof createWritekit>) {
  return JSON.stringify(
    w.state.doc.content.map(b => ({
      id: b.id,
      type: b.type,
      attrs: b.attrs,
      content: nodeInline(b),
    })),
  );
}

describe('Formal State-Machine Verification — @robonen/writekit', () => {
  it('preserves document, schema, inline normalization, selection bounds & undo/redo round-trip across randomized editing traces', async () => {
    const registry = createDefaultRegistry();
    const BLOCK_TYPES = ['paragraph', 'heading', 'blockquote', 'code-block', 'bulleted-list'] as const;
    const MARKS = ['bold', 'italic', 'code'] as const;
    const WORDS = ['alpha', 'beta', 'gamma', 'delta', 'hello', 'world', 'x'] as const;

    const report = await verifyMachine({
      name: 'writekit-document-invariants',
      setup() {
        const doc = createDoc([
          createNode('paragraph', { id: 'b0', content: [{ text: 'hello world', marks: [] }] }),
          createNode('paragraph', { id: 'b1', content: [{ text: 'second line', marks: [] }] }),
        ]);
        const writekit = createWritekit({
          state: createWritekitState({ registry, doc, selection: caret('b0', 5) }),
          // Disable time-based coalescing so every transition is an exact atomic undo step.
          history: { coalesceMs: 0 },
        });
        return { writekit };
      },
      teardown: s => s.writekit.destroy(),
      invariants: [
        {
          name: 'non-empty-unique-blocks',
          check({ writekit }) {
            const blocks = writekit.state.doc.content;
            if (blocks.length < 1)
              return 'document became empty (0 blocks)';
            const seen = new Set<string>();
            for (const b of blocks) {
              if (!b.id)
                return 'block missing id';
              if (seen.has(b.id))
                return `duplicate block id "${b.id}"`;
              seen.add(b.id);
            }
            return true;
          },
        },
        {
          name: 'schema-valid',
          check({ writekit }) {
            const res = validateDocument(writekit.state.doc, writekit.state.schema);
            return res.valid ? true : `schema errors: ${res.errors.join('; ')}`;
          },
        },
        {
          name: 'inline-normalized-and-mark-rules',
          check({ writekit }) {
            const { schema } = writekit.state;
            for (const b of writekit.state.doc.content) {
              const spec = schema.nodeSpec(b.type);
              const runs = nodeInline(b);
              for (let i = 0; i < runs.length; i++) {
                const run = runs[i]!;
                if (run.text.length === 0)
                  return `empty text run in block "${b.id}" at index ${i}`;
                if (i > 0 && marksEq(runs[i - 1]!.marks, run.marks))
                  return `unmerged adjacent runs with identical marks in block "${b.id}" at index ${i}`;
                if (spec?.content.kind === 'text' && spec.content.marks === 'none' && run.marks.length > 0)
                  return `block "${b.id}" (${b.type}) contains forbidden marks: ${JSON.stringify(run.marks)}`;
                const hasCode = run.marks.some(m => m.type === 'code');
                if (hasCode && run.marks.length > 1)
                  return `block "${b.id}" combines exclusive 'code' mark with ${JSON.stringify(run.marks)}`;
              }
            }
            return true;
          },
        },
        {
          name: 'selection-in-bounds',
          check({ writekit }) {
            const sel = writekit.state.selection;
            const doc = writekit.state.doc;
            if (sel.kind === 'node') {
              if (sel.ids.length === 0)
                return 'empty node selection';
              for (const id of sel.ids) {
                if (!blockById(doc, id))
                  return `node selection references missing block "${id}"`;
              }
              return true;
            }
            for (const end of [sel.anchor, sel.focus]) {
              const block = blockById(doc, end.blockId);
              if (!block)
                return `text selection references missing block "${end.blockId}"`;
              const len = inlineLength(nodeInline(block));
              if (end.offset < 0 || end.offset > len)
                return `selection offset ${end.offset} out of bounds [0, ${len}] in block "${block.id}"`;
            }
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'insertText',
          run({ writekit }, ctx) {
            const block = ctx.rng.pick(writekit.state.doc.content);
            const len = inlineLength(nodeInline(block));
            const offset = ctx.rng.int(0, len);
            const word = ctx.rng.pick(WORDS);
            ctx.note(`${block.id}@${offset}+"${word}"`);
            writekit.dispatch(
              createTransaction(writekit.state)
                .insertText({ blockId: block.id, offset }, word)
                .setSelection(caret(block.id, offset + word.length)),
            );
          },
        },
        {
          name: 'deleteRange',
          guard: ({ writekit }) => writekit.state.doc.content.some(b => nodeText(b).length > 0),
          run({ writekit }, ctx) {
            const nonEmpty = writekit.state.doc.content.filter(b => nodeText(b).length > 0);
            const block = ctx.rng.pick(nonEmpty);
            const len = nodeText(block).length;
            const a = ctx.rng.int(0, len - 1);
            const b = ctx.rng.int(a + 1, len);
            ctx.note(`${block.id}[${a}..${b}]`);
            writekit.dispatch(
              createTransaction(writekit.state)
                .deleteText(block.id, a, b)
                .setSelection(caret(block.id, a)),
            );
          },
        },
        {
          name: 'splitBlock',
          guard: ({ writekit }) => writekit.state.doc.content.length < 8,
          run({ writekit }, ctx) {
            const block = ctx.rng.pick(writekit.state.doc.content);
            const len = nodeText(block).length;
            const offset = ctx.rng.int(0, len);
            ctx.note(`${block.id}@${offset}`);
            writekit.dispatch(createTransaction(writekit.state).setSelection(caret(block.id, offset)));
            writekit.command(splitBlock);
          },
        },
        {
          name: 'joinBackward',
          guard: ({ writekit }) => writekit.state.doc.content.length > 1,
          run({ writekit }, ctx) {
            const idx = ctx.rng.int(1, writekit.state.doc.content.length - 1);
            const block = writekit.state.doc.content[idx]!;
            ctx.note(block.id);
            writekit.dispatch(createTransaction(writekit.state).setSelection(caret(block.id, 0)));
            writekit.command(joinBackward);
          },
        },
        {
          name: 'toggleMark',
          guard: ({ writekit }) => writekit.state.doc.content.some(b => nodeText(b).length > 1),
          run({ writekit }, ctx) {
            const nonEmpty = writekit.state.doc.content.filter(b => nodeText(b).length > 1);
            const block = ctx.rng.pick(nonEmpty);
            const len = nodeText(block).length;
            const from = ctx.rng.int(0, len - 1);
            const to = ctx.rng.int(from + 1, len);
            const mark = ctx.rng.pick(MARKS);
            ctx.note(`${mark}@${block.id}[${from}..${to}]`);
            writekit.dispatch(
              createTransaction(writekit.state).setSelection(
                textSelection({ blockId: block.id, offset: from }, { blockId: block.id, offset: to }),
              ),
            );
            writekit.command(toggleMark(mark));
          },
        },
        {
          name: 'turnBlockInto',
          run({ writekit }, ctx) {
            const block = ctx.rng.pick(writekit.state.doc.content);
            const target = ctx.rng.pick(BLOCK_TYPES);
            ctx.note(`${block.id}->${target}`);
            writekit.dispatch(createTransaction(writekit.state).setSelection(caret(block.id, 0)));
            writekit.command(setBlockType(target, target === 'heading' ? { level: 2 } : undefined));
          },
        },
        {
          name: 'moveBlocks',
          guard: ({ writekit }) => writekit.state.doc.content.length >= 2,
          run({ writekit }, ctx) {
            const blocks = writekit.state.doc.content;
            const block = ctx.rng.pick(blocks);
            const targetIdx = ctx.rng.int(0, blocks.length);
            ctx.note(`${block.id}->${targetIdx}`);
            writekit.command(moveBlocks([block.id], targetIdx));
          },
        },
        {
          name: 'undo',
          guard: ({ writekit }) => writekit.canUndo(),
          run({ writekit }) {
            writekit.undo();
          },
        },
        {
          name: 'redo',
          guard: ({ writekit }) => writekit.canRedo(),
          run({ writekit }) {
            writekit.redo();
          },
        },
        {
          name: 'undoRedoRoundTripLaw',
          snapshot: ({ writekit }) => snapshotDoc(writekit),
          run({ writekit }, ctx) {
            const block = ctx.rng.pick(writekit.state.doc.content);
            const len = nodeText(block).length;
            const offset = ctx.rng.int(0, len);
            ctx.note(`roundtrip:${block.id}@${offset}`);
            writekit.dispatch(
              createTransaction(writekit.state)
                .insertText({ blockId: block.id, offset }, 'Z')
                .setSelection(caret(block.id, offset + 1)),
            );
            const afterEdit = snapshotDoc(writekit);
            const undone = writekit.undo();
            if (!undone)
              throw new Error('undo() returned false right after edit');
            const afterUndo = snapshotDoc(writekit);
            const redone = writekit.redo();
            if (!redone)
              throw new Error('redo() returned false right after undo');
            const afterRedo = snapshotDoc(writekit);
            // Leave undone so postcondition checks exact restoration to `before`.
            writekit.undo();
            return { afterEdit, afterUndo, afterRedo };
          },
          post({ writekit }, before, res) {
            if (res.afterUndo !== before)
              return 'undo() did not restore exact document snapshot';
            if (res.afterRedo !== res.afterEdit)
              return 'redo() did not restore exact post-edit snapshot';
            if (snapshotDoc(writekit) !== before)
              return 'second undo() did not restore exact document snapshot';
            return true;
          },
        },
      ],
    }, { seeds: 10, steps: 60 });

    expect(report.totalSteps).toBe(600);
  });
});
