<script lang="ts">
import type { Node } from '../../../model';

export interface WritekitBlockGutterProps {
  /** Gap between the gutter and the block's edge, px. @default 8 */
  sideOffset?: number;
  /** How long the gutter lingers after the pointer leaves it and the editor, ms. @default 150 */
  hideDelay?: number;
  /** Characters of the dragged block's text shown in the default ghost. @default 40 */
  ghostLength?: number;
  /** Accessible label for the gutter toolbar. @default 'Block actions' */
  label?: string;
}

const DEFAULT_PIN_OWNER = Symbol('default-gutter-pin');
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { shallowEqualArray } from '@robonen/stdlib';
import { useEventListener, useTimeoutFn } from '@robonen/vue';
import type { Measurable } from '@robonen/primitives';
import { PopperContent, PopperRoot, Portal } from '@robonen/primitives';
import { blockById, nodeText } from '../../../model';
import { useWritekitContext } from '../../context';
import { useBlockDrag } from '../../dnd';
import { provideBlockGutterContext } from './context';

const { sideOffset = 8, hideDelay = 150, ghostLength = 40, label = 'Block actions' } = defineProps<WritekitBlockGutterProps>();

defineSlots<{
  /** The gutter's controls: `WritekitBlockInserter`, `WritekitBlockHandle`, or your own. */
  default?: (props: { block: Node }) => unknown;
  /** What follows the pointer during a drag; defaults to the first block's text or title. */
  ghost?: (props: { blocks: Node[] }) => unknown;
}>();

const ctx = useWritekitContext();
const drag = useBlockDrag(ctx);

const hoveredId = ref<string | null>(null);
const pinOwners = new Set<symbol>();
const pinned = ref(false);
const overGutter = ref(false);
let lastPointerTarget: EventTarget | null = null;

// Subscribe to `docBlocks` (not `ctx.state`) so selection-only moves don't re-evaluate.
const block = computed(() => {
  const id = hoveredId.value;
  if (!id)
    return null;
  void ctx.docBlocks.value;
  return blockById(ctx.writekit.state.doc, id);
});
const visible = computed(() => block.value !== null && ctx.config.editable && drag.session.value === null);

/** How much of an atom (image, divider) the controls line up with: its top band, not its middle. */
const ATOM_BAND = 40;

function firstLineRect(id: string): DOMRect {
  const wrapper = ctx.blockViews.get(id);
  if (!wrapper)
    return new DOMRect();

  const box = wrapper.getBoundingClientRect();
  const host = ctx.blockElements.get(id);
  if (!host)
    return new DOMRect(box.left, box.top, box.width, Math.min(box.height, ATOM_BAND));

  const style = getComputedStyle(host);
  const inner = host.getBoundingClientRect();
  const top = inner.top + Number.parseFloat(style.paddingTop) + Number.parseFloat(style.borderTopWidth);
  return new DOMRect(box.left, top, box.width, firstLineHeight(host, style));
}

function firstLineHeight(host: HTMLElement, style: CSSStyleDeclaration): number {
  const lineHeight = Number.parseFloat(style.lineHeight);
  if (Number.isFinite(lineHeight))
    return lineHeight;

  const text = host.ownerDocument.createTreeWalker(host, NodeFilter.SHOW_TEXT).nextNode();
  if (text?.nodeValue) {
    const range = host.ownerDocument.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 1);
    const rect = range.getClientRects()[0];
    if (rect?.height)
      return rect.height;
  }

  return host.getBoundingClientRect().height;
}

const reference = shallowRef<Measurable | undefined>();

watch(hoveredId, (id) => {
  reference.value = id ? { getBoundingClientRect: () => firstLineRect(id) } : undefined;
});

const hideLater = useTimeoutFn(() => {
  if (!pinned.value && !overGutter.value)
    hoveredId.value = null;
}, hideDelay, { immediate: false });

function hide(): void {
  hideLater.stop();
  hoveredId.value = null;
  lastPointerTarget = null;
}

function show(id: string): void {
  hideLater.stop();
  hoveredId.value = id;
}

function onPointerMove(event: PointerEvent): void {
  if (drag.session.value || pinned.value)
    return;

  if (event.target === lastPointerTarget)
    return;
  lastPointerTarget = event.target;

  const wrapper = (event.target as Element | null)?.closest<HTMLElement>('[data-block-id]');
  const id = wrapper?.dataset['blockId'];

  if (id && id !== hoveredId.value)
    show(id);
  else if (!id && hoveredId.value)
    hideLater.start();
}

function onPointerLeave(): void {
  lastPointerTarget = null;
  if (!pinned.value)
    hideLater.start();
}

// Typing means the pointer is out of the way; Tab/navigation keys stay ignored.
function onKeydown(event: KeyboardEvent): void {
  if (pinned.value || event.key === 'Tab')
    return;
  hide();
}

useEventListener(ctx.contentRoot, 'pointermove', onPointerMove, { passive: true });
useEventListener(ctx.contentRoot, 'pointerleave', onPointerLeave);
useEventListener(ctx.contentRoot, 'keydown', onKeydown);

function onTransaction(): void {
  if (hoveredId.value && !blockById(ctx.writekit.state.doc, hoveredId.value))
    hide();
}

ctx.writekit.on('transaction', onTransaction);
onBeforeUnmount(() => ctx.writekit.off('transaction', onTransaction));

provideBlockGutterContext({
  block,
  drag,
  pin: (value, owner = DEFAULT_PIN_OWNER) => {
    if (value)
      pinOwners.add(owner);
    else
      pinOwners.delete(owner);

    const nextPinned = pinOwners.size > 0;
    pinned.value = nextPinned;
    if (!nextPinned)
      hideLater.start();
  },
  hide,
});

const EMPTY_NODES: Node[] = Object.freeze([]) as unknown as Node[];

const draggedBlocks = computed<Node[]>((prev) => {
  const live = drag.session.value;
  if (!live)
    return EMPTY_NODES;
  const next = live.ids.map(id => blockById(ctx.writekit.state.doc, id)).filter((node): node is Node => node !== null);
  return shallowEqualArray(prev, next) ? prev! : next;
});

const ghostLabel = computed(() => {
  const first = draggedBlocks.value[0];
  if (!first)
    return '';

  const text = nodeText(first).trim();
  const textLabel = text || ctx.registry.getBlock(first.type)?.meta?.title || first.type;
  const more = draggedBlocks.value.length > 1 ? ` +${draggedBlocks.value.length - 1}` : '';
  return textLabel.slice(0, ghostLength) + (text.length > ghostLength ? '…' : '') + more;
});

const ghostStyle = computed((prev) => {
  const live = drag.session.value;
  if (!live)
    return undefined;
  const transform = `translate(${live.pointer.x + 12}px, ${live.pointer.y + 12}px)`;
  if (prev && prev.transform === transform)
    return prev;
  return { position: 'fixed', left: '0', top: '0', transform, pointerEvents: 'none' } as const;
});

const indicatorStyle = computed((prev) => {
  const line = drag.session.value?.indicator;
  if (!line)
    return undefined;
  const left = `${line.x}px`;
  const top = `${line.y}px`;
  const width = `${line.width}px`;
  if (prev && prev.left === left && prev.top === top && prev.width === width)
    return prev;
  return { position: 'fixed', left, top, width, pointerEvents: 'none' } as const;
});
</script>

<template>
  <PopperRoot>
    <Portal>
      <PopperContent
        v-if="visible && reference"
        :reference="reference"
        side="left"
        align="center"
        :side-offset="sideOffset"
        :collision-padding="4"
        :avoid-collisions="false"
      >
        <!-- mousedown.prevent: the editor keeps focus and its selection while the gutter is used. -->
        <div
          class="writekit-block-gutter"
          data-writekit-block-gutter=""
          role="toolbar"
          :aria-label="label"
          @mousedown.prevent
          @pointerenter="overGutter = true; hideLater.stop()"
          @pointerleave="overGutter = false; onPointerLeave()"
        >
          <slot :block="block!" />
        </div>
      </PopperContent>
    </Portal>

    <Portal>
      <div
        v-if="indicatorStyle"
        class="writekit-drop-indicator"
        data-writekit-drop-indicator=""
        aria-hidden="true"
        :style="indicatorStyle"
      />
    </Portal>

    <Portal>
      <div
        v-if="ghostStyle"
        class="writekit-drag-ghost"
        data-writekit-drag-ghost=""
        aria-hidden="true"
        :style="ghostStyle"
      >
        <slot name="ghost" :blocks="draggedBlocks">{{ ghostLabel }}</slot>
      </div>
    </Portal>
  </PopperRoot>
</template>
