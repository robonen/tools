<script lang="ts">
import type { Direction } from '../../../utilities/config-provider';

/**
 * A menu of actions (WAI-ARIA menu): holds the open state (`v-model:open`)
 * and what its parts share. It renders no element and has no trigger of its
 * own: dropdown menus, context menus and menubars are built on it.
 */
export interface MenuRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Reading direction (arrow keys, submenu side). @default the `ConfigProvider`'s, else `'ltr'` */
  dir?: Direction;
  /**
   * The open menu takes over the page: traps focus, blocks outside pointer
   * events, locks page scroll and hides the rest from assistive technology.
   * @default true
   */
  modal?: boolean;
}

export interface MenuRootEmits {
  /** The open state changed (`v-model:open`). */
  'update:open': [value: boolean];
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { provideMenuContext } from '../composables/context';
import { useMenu } from '../composables/useMenu';

const props = withDefaults(defineProps<MenuRootProps>(), { open: undefined, modal: true });
const emit = defineEmits<MenuRootEmits>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useMenu({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  dir: () => props.dir,
  modal: () => props.modal,
  onChange: open => emit('update:open', open),
});

provideMenuContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open });

const { open: isOpen } = api;
</script>

<template>
  <slot :open="isOpen" />
</template>
