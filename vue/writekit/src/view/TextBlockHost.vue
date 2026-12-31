<script lang="ts">
import type { Node } from '../model';
import type { BlockDefinition } from '../registry';
import { shallowEqualRecord } from '@robonen/stdlib';

const EMPTY_ATTRS: Record<string, string> = Object.freeze({});
</script>

<script setup lang="ts">
import type { IntrinsicElementAttributes } from 'vue';
import { computed, onBeforeUnmount, watch } from 'vue';
import { Primitive } from '@robonen/primitives';
import { unrefElement } from '@robonen/vue';
import { inlineLength, nodeInline } from '../model';
import { useWritekitContext } from './context';
import { renderRuns } from './inline-content';

export interface TextBlockHostProps {
  block: Node;
  definition: BlockDefinition;
}

const { block, definition } = defineProps<TextBlockHostProps>();
const ctx = useWritekitContext();

let hostEl: HTMLElement | null = null;

/** Compute `toDOM` once per type/attrs change rather than twice. */
const domSpec = computed(() => definition.spec.toDOM?.(block));

/** The element's tag — derived from the block's `toDOM` (h1, p, …). */
const tag = computed<keyof IntrinsicElementAttributes>(() => {
  const out = domSpec.value;
  if (typeof out === 'string')
    return out as keyof IntrinsicElementAttributes;
  if (Array.isArray(out) && typeof out[0] === 'string')
    return out[0] as keyof IntrinsicElementAttributes;
  return (definition.as ?? 'div') as keyof IntrinsicElementAttributes;
});

const isEmpty = computed(() => inlineLength(nodeInline(block)) === 0);

/** Element attributes contributed by the block's `toDOM` (e.g. callout/list styling). */
const hostAttrs = computed<Record<string, string>>((prev) => {
  const out = domSpec.value;
  let next: Record<string, string> = EMPTY_ATTRS;
  if (Array.isArray(out) && out.length > 1) {
    const second = out[1];
    if (second && typeof second === 'object' && !Array.isArray(second))
      next = second as Record<string, string>;
  }
  return shallowEqualRecord(prev, next) ? prev! : next;
});

/**
 * Function ref: Vue invokes function refs on every patch, not only mount / tag
 * swap. Guarding `node === hostEl` ensures keystrokes never repaint the live
 * DOM or destroy active IME compositions; only genuine mount or tag-swap paints.
 */
function setHost(el: unknown): void {
  const unwrapped = unrefElement(el as HTMLElement | null);
  const node = unwrapped instanceof HTMLElement ? unwrapped : null;
  if (node === hostEl)
    return;

  hostEl = node;

  if (node) {
    ctx.blockElements.set(block.id, node);
    renderRuns(node, nodeInline(block), ctx.registry);
  }
}

onBeforeUnmount(() => {
  hostEl = null;
  ctx.blockElements.delete(block.id);
});

// Re-paint only for foreign changes (undo/redo, commands, remote, another block)
// — never for our own keystrokes (origin === block.id), where the DOM is current.
watch(
  () => block.content,
  () => {
    if (ctx.composing.value || ctx.lastOrigin.value === block.id || !hostEl)
      return;
    renderRuns(hostEl, nodeInline(block), ctx.registry);
  },
  { flush: 'post' },
);
</script>

<template>
  <Primitive
    :ref="setHost"
    :as="tag"
    v-bind="hostAttrs"
    data-block-content=""
    :data-block-id="block.id"
    :data-empty="isEmpty ? '' : undefined"
    :data-placeholder="definition.placeholder"
  />
</template>
