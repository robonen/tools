<script lang="ts">
import type { Direction } from '../../../utilities/config-provider';

/**
 * A menu of actions opened at the pointer on right-click or touch/pen
 * long-press, built on `Menu`: pairs a `ContextMenuTrigger` region with a
 * floating `ContextMenuContent` list and inherits keyboard navigation,
 * typeahead, checkbox/radio items, and nested submenus. Holds the open state
 * (`v-model:open`) and renders no element.
 */
export interface ContextMenuRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Reading direction (arrow keys, cursor/submenu side). @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: Direction;
  /**
   * Trap focus, block outside pointer events, lock page scroll, and hide the
   * rest of the page from assistive technology while open. @default true
   */
  modal?: boolean;
  /**
   * Duration in milliseconds from a touch or pen press until the menu opens
   * (long-press). Right-click opens immediately. @default 700
   */
  pressOpenDelay?: number;
}

export interface ContextMenuRootEmits {
  /** The open state changed (`v-model:open`). */
  'update:open': [value: boolean];
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { provideMenuContext } from '../../menu';
import { provideContextMenuContext } from '../composables/context';
import { useContextMenu } from '../composables/useContextMenu';

const props = withDefaults(defineProps<ContextMenuRootProps>(), {
  open: undefined,
  modal: undefined,
});
const emit = defineEmits<ContextMenuRootEmits>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useContextMenu({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  dir: () => props.dir,
  modal: () => props.modal,
  pressOpenDelay: () => props.pressOpenDelay,
  onChange: open => emit('update:open', open),
});

provideContextMenuContext(api);
provideMenuContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open });

const { open: isOpen } = api;
</script>

<template>
  <slot :open="isOpen" />
</template>
