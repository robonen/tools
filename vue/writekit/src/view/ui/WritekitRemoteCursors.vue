<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { getOwnerDocument } from '@robonen/platform/browsers';
import { shallowEqualArray } from '@robonen/stdlib';
import { useRafCoalesce, useResizeObserver } from '@robonen/vue';
import type { RemoteCursor } from '../../crdt';
import type { Transaction } from '../../state';
import { useWritekitContext } from '../context';
import type { RectBox } from './rect';
import { sameBox } from './rect';

export interface WritekitRemoteCursorsProps {
  cursors: readonly RemoteCursor[];
}

const props = defineProps<WritekitRemoteCursorsProps>();
const ctx = useWritekitContext();

interface RenderedCursor {
  clientId: string;
  name: string;
  color: string;
  caret: RectBox | null;
  highlights: RectBox[];
}

const container = useTemplateRef<HTMLElement>('container');
const rendered = shallowRef<RenderedCursor[]>([]);

function domPoint(blockId: string, offset: number): { node: Node; offset: number } | null {
  const host = ctx.blockElements.get(blockId);
  return host ? ctx.selection.offsetToDomPoint(host, offset) : null;
}

function sameRenderedCursor(ca: RenderedCursor, cb: RenderedCursor): boolean {
  return ca.clientId === cb.clientId
    && ca.name === cb.name
    && ca.color === cb.color
    && sameBox(ca.caret, cb.caret)
    && shallowEqualArray(ca.highlights, cb.highlights, sameBox);
}

function relativize(rect: DOMRect, base: DOMRect): RectBox {
  return { top: rect.top - base.top, left: rect.left - base.left, width: rect.width, height: rect.height || 18 };
}

function recompute(): void {
  const root = container.value;
  const doc = getOwnerDocument(root);
  if (!root || !doc || props.cursors.length === 0) {
    if (rendered.value.length > 0)
      rendered.value = [];
    return;
  }

  // Measure against the overlay itself — it is the positioned ancestor the
  // caret/highlight children are laid out in, so coordinates line up exactly.
  const base = root.getBoundingClientRect();
  const next: RenderedCursor[] = [];

  for (let c = 0; c < props.cursors.length; c++) {
    const cursor = props.cursors[c]!;
    const selection = cursor.selection;
    if (!selection || selection.kind !== 'text')
      continue;

    const focusPoint = domPoint(selection.focus.blockId, selection.focus.offset);
    if (!focusPoint)
      continue;

    const caretRange = doc.createRange();
    caretRange.setStart(focusPoint.node, focusPoint.offset);
    caretRange.collapse(true);
    const caret = relativize(caretRange.getBoundingClientRect(), base);

    const highlights: RectBox[] = [];
    const collapsed = selection.anchor.blockId === selection.focus.blockId && selection.anchor.offset === selection.focus.offset;

    if (!collapsed) {
      const anchorPoint = domPoint(selection.anchor.blockId, selection.anchor.offset);
      if (anchorPoint) {
        const range = doc.createRange();
        range.setStart(anchorPoint.node, anchorPoint.offset);
        range.setEnd(focusPoint.node, focusPoint.offset);
        if (range.collapsed) {
          // Selection runs backwards (focus before anchor) — swap the ends.
          range.setStart(focusPoint.node, focusPoint.offset);
          range.setEnd(anchorPoint.node, anchorPoint.offset);
        }
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i++) {
          const rect = rects[i]!;
          if (rect.width > 0)
            highlights.push(relativize(rect, base));
        }
      }
    }

    next.push({
      clientId: cursor.clientId,
      name: cursor.user?.name ?? 'Anon',
      color: cursor.user?.color ?? '#ef4444',
      caret,
      highlights,
    });
  }

  if (!shallowEqualArray(rendered.value, next, sameRenderedCursor))
    rendered.value = next;
}

const { schedule } = useRafCoalesce(recompute);

function onTransaction(tr: Transaction): void {
  if (tr.steps.length === 0 || props.cursors.length === 0)
    return;
  schedule();
}

watch(() => props.cursors, () => schedule());
useResizeObserver([container, ctx.contentRoot], () => schedule());
ctx.writekit.on('transaction', onTransaction);
onMounted(recompute);
onBeforeUnmount(() => ctx.writekit.off('transaction', onTransaction));
</script>

<template>
  <div ref="container" class="writekit-remote-cursors" aria-hidden="true">
    <template v-for="cursor in rendered" :key="cursor.clientId">
      <div
        v-for="(hl, i) in cursor.highlights"
        :key="`${cursor.clientId}-hl-${i}`"
        class="writekit-remote-selection"
        :style="{ top: `${hl.top}px`, left: `${hl.left}px`, width: `${hl.width}px`, height: `${hl.height}px`, '--cursor-color': cursor.color }"
      />
      <div
        v-if="cursor.caret"
        class="writekit-remote-caret"
        :style="{ top: `${cursor.caret.top}px`, left: `${cursor.caret.left}px`, height: `${cursor.caret.height}px`, '--cursor-color': cursor.color }"
      >
        <span class="writekit-remote-caret-label">{{ cursor.name }}</span>
      </div>
    </template>
  </div>
</template>
