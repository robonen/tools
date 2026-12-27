<script lang="ts">
/**
 * A submenu: a `MenuSubTrigger` item of the menu around it opens its
 * `MenuSubContent`. Holds its open state (`v-model:open`); it closes with
 * the menu around it. Renders no element.
 */
export interface MenuSubProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
}

export interface MenuSubEmits {
  /** The open state changed (`v-model:open`). */
  'update:open': [value: boolean];
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { injectMenuContext, provideMenuContext } from '../composables/context';
import { useMenu } from '../composables/useMenu';

const props = withDefaults(defineProps<MenuSubProps>(), { open: undefined });
const emit = defineEmits<MenuSubEmits>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useMenu({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  parent: injectMenuContext(),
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
