<script lang="ts">
/**
 * A card that previews what a link points to (a profile on an @mention, a
 * page preview) for sighted pointer and keyboard users: it opens after
 * `openDelay` while the trigger is hovered or focused and closes
 * `closeDelay` after the pointer or focus leaves. Keep essential information
 * out of it: screen readers and touch users don't get it. Holds the open
 * state (`v-model:open` or `defaultOpen`); it renders no element.
 */
export interface HoverCardRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** The delay (ms) before it opens on hover or focus. @default 700 */
  openDelay?: number;
  /** The delay (ms) before it closes once the pointer or focus is gone. @default 300 */
  closeDelay?: number;
}

export interface HoverCardRootEmits {
  /** The open state changed (`v-model:open`). */
  'update:open': [value: boolean];
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../popper/composables/context';
import { provideHoverCardContext } from '../composables/context';
import { useHoverCard } from '../composables/useHoverCard';

const props = withDefaults(defineProps<HoverCardRootProps>(), { open: undefined });
const emit = defineEmits<HoverCardRootEmits>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useHoverCard({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  openDelay: () => props.openDelay,
  closeDelay: () => props.closeDelay,
  onChange: open => emit('update:open', open),
});

provideHoverCardContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open });

const { open: isOpen } = api;
</script>

<template>
  <slot :open="isOpen" />
</template>
