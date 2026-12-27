<script lang="ts">
import type { Direction } from '../../../utilities/config-provider';

/**
 * A button-triggered menu of actions, built on `Menu`: pairs a persistent
 * `DropdownMenuTrigger` button with a floating `DropdownMenuContent` list and
 * inherits keyboard navigation, typeahead, checkbox/radio items, and nested
 * submenus. Holds the open state (`v-model:open`) and renders no element.
 */
export interface DropdownMenuRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Reading direction (arrow keys, submenu side). @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: Direction;
  /**
   * Trap focus, block outside pointer events, lock page scroll, and hide the
   * rest of the page from assistive technology while open. @default true
   */
  modal?: boolean;
}

export interface DropdownMenuRootEmits {
  /** The open state changed (`v-model:open`). */
  'update:open': [value: boolean];
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { provideMenuContext } from '../../menu';
import { provideDropdownMenuContext } from '../composables/context';
import { useDropdownMenu } from '../composables/useDropdownMenu';

const props = withDefaults(defineProps<DropdownMenuRootProps>(), {
  open: undefined,
  modal: undefined,
});
const emit = defineEmits<DropdownMenuRootEmits>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useDropdownMenu({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  dir: () => props.dir,
  modal: () => props.modal,
  onChange: open => emit('update:open', open),
});

provideDropdownMenuContext(api);
provideMenuContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open });

const { open: isOpen } = api;
</script>

<template>
  <slot :open="isOpen" />
</template>
