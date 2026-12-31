<script lang="ts">
import type { Side } from '@robonen/primitives';

export interface WritekitBlockInserterProps {
  /** Accessible name of the button. @default 'Add a block' */
  label?: string;
  /** Which side of the button the picker opens on. @default 'bottom' */
  menuSide?: Side;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { groupBy } from '@robonen/stdlib';
import { getOwnerDocument } from '@robonen/platform/browsers';
import { MenuContent, MenuItem, MenuLabel, MenuPortal, MenuRoot, MenuSeparator } from '@robonen/primitives';
import type { Node } from '../../../model';
import { createNode } from '../../../model';
import { insertBlockBeside } from '../../../commands';
import { useWritekitContext } from '../../context';
import type { SlashItem } from '../slash-items';
import { listBlockItems } from '../slash-items';
import { useBlockGutterContext } from './context';

const { label = 'Add a block', menuSide = 'bottom' } = defineProps<WritekitBlockInserterProps>();

defineSlots<{
  /** The button's content; defaults to a plus sign. */
  default?: () => unknown;
  /** How one picker entry renders; defaults to its title. */
  item?: (props: { item: SlashItem }) => unknown;
}>();

const ctx = useWritekitContext();
const gutter = useBlockGutterContext();
const pinOwner = Symbol('block-inserter');
const open = ref(false);
const button = useTemplateRef<HTMLButtonElement>('button');
/** Alt while opening means "above"; remembered until the pick. */
let above = false;

/** Every pickable block (variants expanded), in registration order, grouped by `meta.group`. */
const groups = computed(() => {
  const grouped = groupBy(listBlockItems(ctx.registry), item => item.group);
  return Object.entries(grouped).map(([name, items]) => ({ name, items }));
});

watch(open, value => gutter.pin(value, pinOwner));
onBeforeUnmount(() => gutter.pin(false, pinOwner));

function togglePicker(event: MouseEvent | KeyboardEvent): void {
  if (!gutter.block.value)
    return;

  if (open.value) {
    open.value = false;
    return;
  }

  above = event.altKey;
  void nextTick(() => {
    open.value = true;
  });
}

/** The button owns its own toggling; a press on it is not an outside press. */
function keepOpenOnOwnButton(event: PointerEvent | MouseEvent): void {
  const target = event.target as globalThis.Node | null;
  if (target && button.value?.contains(target))
    event.preventDefault();
}

/** Insert an empty block of the picked type beside the current one and go there. */
function pick(item: SlashItem): void {
  const block = gutter.block.value;
  if (!block)
    return;

  const def = ctx.registry.getBlock(item.type);
  const attrs = ctx.writekit.state.schema.coerceAttrs(item.type, item.attrs);
  const node: Node = def?.spec.content.kind === 'text'
    ? createNode(item.type, { attrs, content: [] })
    : createNode(item.type, { attrs });

  const inserted = ctx.exec(insertBlockBeside(block.id, node, { above }));
  if (inserted && def?.spec.content.kind === 'text') {
    void nextTick(() => {
      ctx.focusBlock(node.id, 'start');
    });
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault();
    togglePicker(event);
  }
}

function onCloseAutoFocus(event: Event): void {
  event.preventDefault();
  const doc = getOwnerDocument(ctx.contentRoot.value);
  if (!open.value && (!doc || !ctx.contentRoot.value?.contains(doc.activeElement)))
    ctx.contentRoot.value?.focus({ preventScroll: true });
}
</script>

<template>
  <MenuRoot v-model:open="open" :modal="false">
    <button
      ref="button"
      type="button"
      class="writekit-block-inserter"
      data-writekit-block-inserter=""
      :aria-label="label"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="togglePicker"
      @keydown="onKeydown"
    >
      <slot>+</slot>
    </button>

    <MenuPortal>
      <MenuContent
        v-if="gutter.block.value"
        class="writekit-block-menu"
        data-writekit-block-menu=""
        data-writekit-block-picker=""
        :reference="button ?? undefined"
        :side="menuSide"
        align="start"
        :side-offset="6"
        :collision-padding="8"
        loop
        @close-auto-focus="onCloseAutoFocus"
        @pointer-down-outside="keepOpenOnOwnButton"
      >
        <template v-for="(group, index) in groups" :key="group.name">
          <MenuSeparator v-if="index > 0" data-writekit-menu-separator="" />
          <MenuLabel data-writekit-menu-label="">
            {{ group.name }}
          </MenuLabel>
          <MenuItem
            v-for="item in group.items"
            :key="item.title"
            data-writekit-menu-item=""
            :text-value="item.title"
            @select="pick(item)"
          >
            <slot name="item" :item="item">{{ item.title }}</slot>
          </MenuItem>
        </template>
      </MenuContent>
    </MenuPortal>
  </MenuRoot>
</template>
