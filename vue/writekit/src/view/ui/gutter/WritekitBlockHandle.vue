<script lang="ts">
import type { Side } from '@robonen/primitives';

export interface WritekitBlockHandleLabels {
  handle?: string;
  turnInto?: string;
  duplicate?: string;
  moveUp?: string;
  moveDown?: string;
  remove?: string;
}

export interface WritekitBlockHandleProps {
  /** Text of the built-in menu items and the handle's accessible name. */
  labels?: WritekitBlockHandleLabels;
  /** Which side of the handle the menu opens on. @default 'right' */
  menuSide?: Side;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { MenuContent, MenuItem, MenuPortal, MenuRoot, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger } from '@robonen/primitives';
import type { Node } from '../../../model';
import { blockById, blockIndex, inlineLength, nodeInline, nodeSelection } from '../../../model';
import { convertBlock, duplicateBlock, moveBlocks, removeBlock } from '../../../commands';
import { createTransaction } from '../../../state';
import { useWritekitContext } from '../../context';
import type { SlashItem } from '../slash-items';
import { getTurnIntoItems } from '../slash-items';
import { useBlockGutterContext } from './context';

const { labels = {}, menuSide = 'right' } = defineProps<WritekitBlockHandleProps>();

const slots = defineSlots<{
  /** The grip itself; defaults to a braille grip glyph. */
  default?: () => unknown;
  /** Extra items, rendered after the built-in ones. */
  menu?: (props: { block: Node; close: () => void }) => unknown;
}>();

const ctx = useWritekitContext();
const gutter = useBlockGutterContext();
const pinOwner = Symbol('block-handle');
const open = ref(false);
const handle = useTemplateRef<HTMLButtonElement>('handle');

const EMPTY_TURN_INTO: SlashItem[] = Object.freeze([]) as unknown as SlashItem[];

const text = computed((prev) => {
  const handleLabel = labels.handle ?? 'Drag to move, click for options';
  const turnIntoLabel = labels.turnInto ?? 'Turn into';
  const duplicateLabel = labels.duplicate ?? 'Duplicate';
  const moveUpLabel = labels.moveUp ?? 'Move up';
  const moveDownLabel = labels.moveDown ?? 'Move down';
  const removeLabel = labels.remove ?? 'Delete';
  if (
    prev
    && prev.handle === handleLabel
    && prev.turnInto === turnIntoLabel
    && prev.duplicate === duplicateLabel
    && prev.moveUp === moveUpLabel
    && prev.moveDown === moveDownLabel
    && prev.remove === removeLabel
  ) {
    return prev;
  }
  return {
    handle: handleLabel,
    turnInto: turnIntoLabel,
    duplicate: duplicateLabel,
    moveUp: moveUpLabel,
    moveDown: moveDownLabel,
    remove: removeLabel,
  };
});

const block = gutter.block;
const isText = computed(() => block.value !== null && ctx.writekit.state.schema.nodeSpec(block.value.type)?.content.kind === 'text');
const cachedTurnInto = getTurnIntoItems(ctx.registry);
const turnInto = computed<SlashItem[]>(() => (isText.value ? cachedTurnInto : EMPTY_TURN_INTO));
const index = computed(() => {
  void ctx.docBlocks.value;
  return block.value ? blockIndex(ctx.writekit.state.doc, block.value.id) : -1;
});
const count = computed(() => ctx.docBlocks.value.length);

function isCurrent(item: SlashItem): boolean {
  const node = block.value;
  if (!node || node.type !== item.type)
    return false;
  return Object.entries(item.attrs ?? {}).every(([key, value]) => node.attrs[key] === value);
}

function openMenu(): void {
  const node = block.value;
  if (!node)
    return;

  ctx.dispatch(createTransaction(ctx.writekit.state).setSelection(nodeSelection([node.id])).setMeta('selectionOnly', true));
  void nextTick(() => {
    open.value = true;
  });
}

function close(): void {
  open.value = false;
}

watch(open, value => gutter.pin(value, pinOwner));
onBeforeUnmount(() => gutter.pin(false, pinOwner));

/** After an action the caret goes back into the block; an atom stays selected. */
function settle(id: string): void {
  void nextTick(() => {
    const node = blockById(ctx.writekit.state.doc, id);
    if (node && ctx.writekit.state.schema.nodeSpec(node.type)?.content.kind === 'text')
      ctx.focusBlock(id, inlineLength(nodeInline(node)));
    else
      ctx.contentRoot.value?.focus({ preventScroll: true });
  });
}

function run(action: (id: string) => void): void {
  const node = block.value;
  if (!node)
    return;
  action(node.id);
}

function convert(item: SlashItem): void {
  run((id) => {
    ctx.exec(convertBlock(id, item.type, ctx.writekit.state.schema.coerceAttrs(item.type, item.attrs)));
    settle(id);
  });
}

function duplicate(): void {
  run(id => ctx.exec(duplicateBlock(id)));
}

function move(delta: -1 | 1): void {
  run((id) => {
    const at = blockIndex(ctx.writekit.state.doc, id);
    ctx.exec(moveBlocks([id], delta < 0 ? at - 1 : at + 2));
    settle(id);
  });
}

function remove(): void {
  run((id) => {
    ctx.exec(removeBlock(id));
    gutter.hide();
  });
}

function onPointerDown(event: PointerEvent): void {
  const node = block.value;
  if (!node || open.value)
    return;
  gutter.drag.press(event, node.id, openMenu);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault();
    openMenu();
  }
}

function onCloseAutoFocus(event: Event): void {
  event.preventDefault();
  if (!open.value)
    ctx.contentRoot.value?.focus({ preventScroll: true });
}
</script>

<template>
  <MenuRoot v-model:open="open" :modal="false">
    <button
      ref="handle"
      type="button"
      class="writekit-block-handle"
      data-writekit-block-handle=""
      :aria-label="text.handle"
      aria-haspopup="menu"
      :aria-expanded="open"
      style="touch-action: none"
      @pointerdown="onPointerDown"
      @keydown="onKeydown"
    >
      <slot>⠿</slot>
    </button>

    <MenuPortal>
      <MenuContent
        v-if="block"
        class="writekit-block-menu"
        data-writekit-block-menu=""
        :reference="handle ?? undefined"
        :side="menuSide"
        align="start"
        :side-offset="6"
        :collision-padding="8"
        loop
        @close-auto-focus="onCloseAutoFocus"
      >
        <MenuSub v-if="turnInto.length > 0">
          <MenuSubTrigger data-writekit-menu-item="" data-submenu="">
            {{ text.turnInto }}
          </MenuSubTrigger>
          <MenuPortal>
            <MenuSubContent
              class="writekit-block-menu"
              data-writekit-block-menu=""
              data-submenu=""
              :side-offset="4"
              loop
            >
              <MenuItem
                v-for="item in turnInto"
                :key="item.title"
                data-writekit-menu-item=""
                :data-active="isCurrent(item) || undefined"
                :aria-current="isCurrent(item) ? 'true' : undefined"
                @select="convert(item)"
              >
                {{ item.title }}
              </MenuItem>
            </MenuSubContent>
          </MenuPortal>
        </MenuSub>

        <MenuItem data-writekit-menu-item="" @select="duplicate">
          {{ text.duplicate }}
        </MenuItem>
        <MenuItem data-writekit-menu-item="" :disabled="index <= 0" @select="move(-1)">
          {{ text.moveUp }}
        </MenuItem>
        <MenuItem data-writekit-menu-item="" :disabled="index < 0 || index >= count - 1" @select="move(1)">
          {{ text.moveDown }}
        </MenuItem>

        <template v-if="slots.menu">
          <MenuSeparator data-writekit-menu-separator="" />
          <slot name="menu" :block="block" :close="close" />
        </template>

        <MenuSeparator data-writekit-menu-separator="" />
        <MenuItem data-writekit-menu-item="" data-danger="" @select="remove">
          {{ text.remove }}
        </MenuItem>
      </MenuContent>
    </MenuPortal>
  </MenuRoot>
</template>
