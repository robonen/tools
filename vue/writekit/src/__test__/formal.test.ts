import { verifyMachine } from '@robonen/vue-verify';
import { describe, expect, it } from 'vitest';
import {
  joinBackward,
  moveBlocks,
  setBlockType,
  splitBlock,
  toggleMark,
} from '../commands';
import { bindCrdt, createNativeProvider } from '../crdt';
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

  it('3-peer CRDT network satisfies Strong Eventual Consistency (SEC), idempotence & schema invariants under out-of-order delivery', async () => {
    const registry = createDefaultRegistry();
    const WORDS = ['alpha', 'beta', 'gamma', 'Z'] as const;
    const MARKS = ['bold', 'italic', 'code'] as const;
    const BLOCK_TYPES = ['paragraph', 'heading', 'blockquote', 'code-block'] as const;

    interface Packet {
      readonly from: number;
      readonly to: number;
      readonly bytes: Uint8Array;
    }

    interface Peer {
      readonly site: string;
      readonly writekit: ReturnType<typeof createWritekit>;
      readonly provider: ReturnType<typeof createNativeProvider>;
      readonly detach: () => void;
    }

    const report = await verifyMachine({
      name: 'writekit-3peer-crdt-sec',
      setup() {
        const packets: Packet[] = [];
        const deliveredHistory: Packet[] = [];
        const seedDoc = createDoc([
          createNode('paragraph', { id: 'b0', content: [{ text: 'shared doc', marks: [] }] }),
          createNode('paragraph', { id: 'b1', content: [{ text: 'line two', marks: [] }] }),
        ]);

        const peers: Peer[] = ['site-a', 'site-b', 'site-c'].map((site, idx) => {
          const state = createWritekitState({
            registry,
            doc: idx === 0
              ? seedDoc
              : createDoc([createNode('paragraph', { id: 'boot', content: [] })]),
          });
          const writekit = createWritekit({ state });
          const provider = createNativeProvider({
            schema: writekit.state.schema,
            site,
            doc: idx === 0 ? seedDoc : undefined,
          });
          const binding = bindCrdt(writekit, provider);
          provider.onLocalOps((bytes) => {
            for (let target = 0; target < 3; target++) {
              if (target !== idx)
                packets.push({ from: idx, to: target, bytes });
            }
          });
          return { site, writekit, provider, detach: () => binding.detach() };
        });

        // Initial sync from peer 0 to peers 1 and 2 so all 3 start on the seeded document:
        const fullFrom0 = peers[0]!.provider.encodeDelta();
        peers[1]!.provider.applyUpdate(fullFrom0);
        peers[2]!.provider.applyUpdate(fullFrom0);
        // Remove boot block on peers 1 & 2 via provider load reconciliation (already reconciled by applyUpdate)
        packets.length = 0;

        return { peers, packets, deliveredHistory };
      },
      teardown(s) {
        for (const p of s.peers) {
          p.detach();
          p.writekit.destroy();
        }
      },
      invariants: [
        {
          name: 'every-peer-schema-and-inline-valid',
          check(s) {
            for (const p of s.peers) {
              const doc = p.writekit.state.doc;
              if (doc.content.length < 1)
                return `${p.site}: document became empty`;
              const v = validateDocument(doc, p.writekit.state.schema);
              if (!v.valid)
                return `${p.site}: schema invalid: ${v.errors.join('; ')}`;
              for (const b of doc.content) {
                const spec = p.writekit.state.schema.nodeSpec(b.type);
                const runs = nodeInline(b);
                for (let i = 0; i < runs.length; i++) {
                  const run = runs[i]!;
                  if (run.text.length === 0)
                    return `${p.site}: empty inline run in ${b.id}`;
                  if (i > 0 && marksEq(runs[i - 1]!.marks, run.marks))
                    return `${p.site}: unmerged runs in ${b.id}`;
                  if (spec?.content.kind === 'text' && spec.content.marks === 'none' && run.marks.length > 0)
                    return `${p.site}: block ${b.id} (${b.type}) contains forbidden marks ${JSON.stringify(run.marks)}`;
                  if (run.marks.some(m => m.type === 'code') && run.marks.length > 1)
                    return `${p.site}: block ${b.id} combines exclusive 'code' mark with ${JSON.stringify(run.marks)}`;
                }
              }
            }
            return true;
          },
        },
        {
          name: 'strong-eventual-consistency-when-quiesced',
          check(s) {
            if (s.packets.length > 0)
              return true;
            const snap0 = snapshotDoc(s.peers[0]!.writekit);
            const snap1 = snapshotDoc(s.peers[1]!.writekit);
            const snap2 = snapshotDoc(s.peers[2]!.writekit);
            if (snap0 !== snap1)
              return `SEC violation (site-a != site-b):\nA=${snap0}\nB=${snap1}`;
            if (snap0 !== snap2)
              return `SEC violation (site-a != site-c):\nA=${snap0}\nC=${snap2}`;
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'peerInsertText',
          weight: 3,
          run(s, ctx) {
            const p = ctx.rng.pick(s.peers);
            const block = ctx.rng.pick(p.writekit.state.doc.content);
            const len = nodeText(block).length;
            const offset = ctx.rng.int(0, len);
            const word = ctx.rng.pick(WORDS);
            ctx.note(`${p.site}:${block.id}@${offset}+"${word}"`);
            p.writekit.dispatch(
              createTransaction(p.writekit.state)
                .insertText({ blockId: block.id, offset }, word)
                .setSelection(caret(block.id, offset + word.length)),
            );
          },
        },
        {
          name: 'peerDeleteText',
          weight: 2,
          guard: s => s.peers.some(p => p.writekit.state.doc.content.some(b => nodeText(b).length > 0)),
          run(s, ctx) {
            const candidates = s.peers.filter(p => p.writekit.state.doc.content.some(b => nodeText(b).length > 0));
            const p = ctx.rng.pick(candidates);
            const nonEmpty = p.writekit.state.doc.content.filter(b => nodeText(b).length > 0);
            const block = ctx.rng.pick(nonEmpty);
            const len = nodeText(block).length;
            const a = ctx.rng.int(0, len - 1);
            const b = ctx.rng.int(a + 1, len);
            ctx.note(`${p.site}:${block.id}[${a}..${b}]`);
            p.writekit.dispatch(
              createTransaction(p.writekit.state)
                .deleteText(block.id, a, b)
                .setSelection(caret(block.id, a)),
            );
          },
        },
        {
          name: 'peerToggleMark',
          guard: s => s.peers.some(p => p.writekit.state.doc.content.some(b => nodeText(b).length > 1)),
          run(s, ctx) {
            const candidates = s.peers.filter(p => p.writekit.state.doc.content.some(b => nodeText(b).length > 1));
            const p = ctx.rng.pick(candidates);
            const nonEmpty = p.writekit.state.doc.content.filter(b => nodeText(b).length > 1);
            const block = ctx.rng.pick(nonEmpty);
            const len = nodeText(block).length;
            const from = ctx.rng.int(0, len - 1);
            const to = ctx.rng.int(from + 1, len);
            const mark = ctx.rng.pick(MARKS);
            ctx.note(`${p.site}:${mark}@${block.id}[${from}..${to}]`);
            p.writekit.dispatch(
              createTransaction(p.writekit.state).setSelection(
                textSelection({ blockId: block.id, offset: from }, { blockId: block.id, offset: to }),
              ),
            );
            p.writekit.command(toggleMark(mark));
          },
        },
        {
          name: 'peerChangeBlockType',
          run(s, ctx) {
            const p = ctx.rng.pick(s.peers);
            const block = ctx.rng.pick(p.writekit.state.doc.content);
            const target = ctx.rng.pick(BLOCK_TYPES);
            ctx.note(`${p.site}:${block.id}->${target}`);
            p.writekit.dispatch(createTransaction(p.writekit.state).setSelection(caret(block.id, 0)));
            p.writekit.command(setBlockType(target, target === 'heading' ? { level: 2 } : undefined));
          },
        },
        {
          name: 'deliverOutOfOrderPacket',
          weight: 3,
          guard: s => s.packets.length > 0,
          run(s, ctx) {
            const idx = ctx.rng.int(0, s.packets.length - 1);
            const [pkt] = s.packets.splice(idx, 1);
            ctx.note(`${pkt!.from}->${pkt!.to}`);
            s.peers[pkt!.to]!.provider.applyUpdate(pkt!.bytes);
            s.deliveredHistory.push(pkt!);
          },
        },
        {
          name: 'replayDuplicatePacket',
          guard: s => s.deliveredHistory.length > 0,
          run(s, ctx) {
            const pkt = ctx.rng.pick(s.deliveredHistory);
            ctx.note(`dup:${pkt.from}->${pkt.to}`);
            s.peers[pkt.to]!.provider.applyUpdate(pkt.bytes);
          },
        },
        {
          name: 'flushNetworkAndAntiEntropy',
          weight: 2,
          run(s, ctx) {
            // Shuffle remaining in-flight packets and deliver all, then run state-vector anti-entropy
            while (s.packets.length > 0) {
              const idx = ctx.rng.int(0, s.packets.length - 1);
              const [pkt] = s.packets.splice(idx, 1);
              s.peers[pkt!.to]!.provider.applyUpdate(pkt!.bytes);
              s.deliveredHistory.push(pkt!);
            }
            for (let i = 0; i < 3; i++) {
              for (let j = 0; j < 3; j++) {
                if (i === j)
                  continue;
                const sv = s.peers[j]!.provider.encodeStateVector();
                const delta = s.peers[i]!.provider.encodeDelta(sv);
                s.peers[j]!.provider.applyUpdate(delta);
              }
            }
          },
        },
      ],
    }, { seeds: 8, steps: 45 });

    expect(report.totalSteps).toBe(360);
  });
});
