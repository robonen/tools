<script lang="ts">
import { getOwnerWindow } from '@robonen/platform/browsers';

export interface WritekitSlashMenuProps {
  /** Character that opens the menu (default `'/'`). */
  trigger?: string;
  /** Accessible label for the slash command listbox. @default 'Insert block' */
  label?: string;
}

/** The caret's client rect when the native selection lives inside `root`. */
function caretRectIn(root: HTMLElement | null): DOMRect | null {
  if (!root)
    return null;

  const selection = getOwnerWindow(root)?.getSelection();
  if (!selection || selection.rangeCount === 0 || !selection.anchorNode)
    return null;

  // Multi-editor isolation: only measure carets inside THIS editor's content root.
  if (!root.contains(selection.anchorNode))
    return null;

  const range = selection.getRangeAt(0);
  const rects = range.getClientRects();
  const rect = rects.length > 0 ? rects[0]! : range.getBoundingClientRect();
  return rect.width || rect.height ? rect : null;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { escapeRegExp, shallowEqualArray } from '@robonen/stdlib';
import type { Measurable } from '@robonen/primitives';
import { DismissableLayer, PopperContent, PopperRoot, Portal } from '@robonen/primitives';
import { defaultDocument, unrefElement, useEventListener, useId } from '@robonen/vue';
import { blockById, blockIndex, caret, createNode, inlineText, isCollapsed, nodeInline, nodeSelection } from '../../model';
import { createTransaction } from '../../state';
import { INACTIVE_SLASH_ARIA, useWritekitContext } from '../context';
import type { SlashItem } from './slash-items';
import { getSlashItems } from './slash-items';
import type { RectBox } from './rect';
import { sameBox } from './rect';

const sameSlashItem = (a: SlashItem, b: SlashItem): boolean => a.title === b.title && a.type === b.type;

const { trigger = '/', label = 'Insert block' } = defineProps<WritekitSlashMenuProps>();

const slots = defineSlots<{
  preview?: (props: { item: SlashItem }) => unknown;
}>();

const ctx = useWritekitContext();
const listboxId = useId(undefined, 'writekit-slash').value;
const open = ref(false);
const items = shallowRef<SlashItem[]>([]);
const highlighted = ref(0);
const reference = shallowRef<Measurable | undefined>();

const layer = useTemplateRef<InstanceType<typeof DismissableLayer>>('layer');
const itemRefs = useTemplateRef<HTMLButtonElement[]>('options');
const layerEl = computed(() => unrefElement(layer.value));

const active = computed<SlashItem | undefined>(() => items.value[highlighted.value]);
const hasPreview = computed(() => slots.preview !== undefined || active.value?.description !== undefined);

function optionId(index: number): string {
  return `${listboxId}-opt-${index}`;
}

// Publish combobox ARIA state to WritekitContent while open; skip no-op
// writes so idle/unchanged states never re-render WritekitContent.
watch([open, highlighted, items], () => {
  const prev = ctx.slashAria.value;
  if (open.value && items.value.length > 0) {
    const activeDescendant = optionId(highlighted.value);
    if (prev.expanded && prev.controls === listboxId && prev.activeDescendant === activeDescendant)
      return;
    ctx.slashAria.value = {
      expanded: true,
      controls: listboxId,
      activeDescendant,
    };
  }
  else if (prev !== INACTIVE_SLASH_ARIA && (prev.expanded || prev.controls !== undefined || prev.activeDescendant !== undefined)) {
    ctx.slashAria.value = INACTIVE_SLASH_ARIA;
  }
});

/** `(start or whitespace) + trigger + query` immediately before the caret. */
const matcher = computed(() =>
  new RegExp(`(?:^|\\s)${escapeRegExp(trigger)}([\\p{L}\\p{N}]*)$`, 'u'));

let triggerBlockId = '';
let triggerStart = 0;
let caretOffset = 0;
let lastRect: RectBox | null = null;

function close(): void {
  lastRect = null;
  if (open.value)
    open.value = false;
}

function refresh(): void {
  if (!ctx.config.editable) {
    close();
    return;
  }

  const sel = ctx.writekit.state.selection;
  if (sel.kind !== 'text' || !isCollapsed(sel) || ctx.composing.value) {
    close();
    return;
  }

  const block = blockById(ctx.writekit.state.doc, sel.focus.blockId);
  const spec = block && ctx.writekit.state.schema.nodeSpec(block.type);

  if (!block || spec?.content.kind !== 'text' || spec.code) {
    close();
    return;
  }

  const before = inlineText(nodeInline(block)).slice(0, sel.focus.offset);
  const match = matcher.value.exec(before);

  if (!match) {
    close();
    return;
  }

  const rect = caretRectIn(ctx.contentRoot.value);
  if (!rect) {
    close();
    return;
  }

  const query = match[1] ?? '';
  const next = getSlashItems(ctx.writekit.state.registry, query);

  if (next.length === 0) {
    close();
    return;
  }

  triggerBlockId = block.id;
  caretOffset = sel.focus.offset;
  triggerStart = caretOffset - query.length - trigger.length;
  if (!shallowEqualArray(items.value, next, sameSlashItem))
    items.value = next;
  highlighted.value = open.value ? Math.min(highlighted.value, next.length - 1) : 0;

  if (!reference.value || !sameBox(lastRect, rect)) {
    lastRect = { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
    reference.value = { getBoundingClientRect: () => caretRectIn(ctx.contentRoot.value) ?? rect };
  }
  open.value = true;
}

function selectItem(item: SlashItem): void {
  const writekit = ctx.writekit;
  const block = blockById(writekit.state.doc, triggerBlockId);

  if (!block) {
    close();
    return;
  }

  const def = writekit.state.registry.getBlock(item.type);
  const tr = createTransaction(writekit.state).deleteText(triggerBlockId, triggerStart, caretOffset);

  const attrs = writekit.state.schema.coerceAttrs(item.type, item.attrs);

  if (def?.spec.content.kind === 'atom') {
    const node = createNode(item.type, { attrs });
    const index = blockIndex(writekit.state.doc, triggerBlockId);
    tr.insertBlock(node, index + 1).setSelection(nodeSelection([node.id]));
  }
  else {
    tr.setBlockType(triggerBlockId, item.type, attrs);
    tr.setSelection(caret(triggerBlockId, triggerStart));
  }

  writekit.dispatch(tr);
  close();
}

function onKeydownCapture(event: KeyboardEvent): void {
  if (!open.value || items.value.length === 0)
    return;

  // Multi-editor isolation: only intercept keys targeting this editor.
  const root = ctx.contentRoot.value;
  if (root && event.target instanceof globalThis.Node && !root.contains(event.target))
    return;

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      event.stopImmediatePropagation();
      highlighted.value = (highlighted.value + 1) % items.value.length;
      break;
    case 'ArrowUp':
      event.preventDefault();
      event.stopImmediatePropagation();
      highlighted.value = (highlighted.value - 1 + items.value.length) % items.value.length;
      break;
    case 'Home':
      event.preventDefault();
      event.stopImmediatePropagation();
      highlighted.value = 0;
      break;
    case 'End':
      event.preventDefault();
      event.stopImmediatePropagation();
      highlighted.value = items.value.length - 1;
      break;
    case 'Enter':
      event.preventDefault();
      event.stopImmediatePropagation();
      selectItem(items.value[highlighted.value]!);
      break;
    case 'Escape':
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      break;
  }
}

watch(highlighted, index => void nextTick(() => {
  itemRefs.value?.[index]?.scrollIntoView({ block: 'nearest' });
}));

function onScrollIntent(event: Event): void {
  if (!open.value)
    return;

  if (layerEl.value && event.target instanceof globalThis.Node && layerEl.value.contains(event.target))
    return;

  event.preventDefault();
}

// Attach keydown and non-passive wheel/touchmove ONLY while the slash menu is open
// so background compositor scrolling is never blocked during normal page use.
const activeDoc = computed(() => (open.value ? defaultDocument : undefined));

ctx.writekit.on('transaction', refresh);
useEventListener(defaultDocument, 'selectionchange', refresh);
useEventListener(activeDoc, 'keydown', onKeydownCapture, { capture: true });
useEventListener(activeDoc, 'wheel', onScrollIntent, { capture: true, passive: false });
useEventListener(activeDoc, 'touchmove', onScrollIntent, { capture: true, passive: false });

onBeforeUnmount(() => {
  ctx.writekit.off('transaction', refresh);
  if (ctx.slashAria.value !== INACTIVE_SLASH_ARIA)
    ctx.slashAria.value = INACTIVE_SLASH_ARIA;
});
</script>

<template>
  <PopperRoot>
    <Portal>
      <PopperContent
        v-if="open && reference"
        :reference="reference"
        side="bottom"
        align="start"
        :side-offset="6"
        :collision-padding="8"
      >
        <DismissableLayer
          ref="layer"
          class="writekit-slash"
          data-writekit-slash=""
          @dismiss="close"
          @focus-outside.prevent
        >
          <div
            :id="listboxId"
            class="writekit-slash-menu"
            role="listbox"
            :aria-label="label"
            data-writekit-slash-menu=""
          >
            <button
              v-for="(item, index) in items"
              :id="optionId(index)"
              :key="item.title"
              ref="options"
              type="button"
              role="option"
              tabindex="-1"
              :data-highlighted="index === highlighted || undefined"
              :aria-selected="index === highlighted"
              @mousedown.prevent="selectItem(item)"
              @mousemove="highlighted = index"
            >
              <span class="slash-title">{{ item.title }}</span>
              <span class="slash-group">{{ item.group }}</span>
            </button>
          </div>

          <aside
            v-if="active && hasPreview"
            class="writekit-slash-preview"
            data-writekit-slash-preview=""
            aria-hidden="true"
          >
            <slot name="preview" :item="active">
              <span class="slash-preview-title">{{ active.title }}</span>
              <span class="slash-preview-text">{{ active.description }}</span>
            </slot>
          </aside>
        </DismissableLayer>
      </PopperContent>
    </Portal>
  </PopperRoot>
</template>
