<script lang="ts">
/**
 * A panel anchored to a trigger, for interactive content such as forms,
 * settings or details: a Trigger, an optional Anchor, a Portal and the
 * Content (with an optional Arrow and Close). Holds the open state
 * (`v-model:open` or `defaultOpen`); it renders no element. Non-modal by
 * default; `modal` traps focus, hides the rest of the page from assistive
 * technology, blocks pointer events outside it and locks page scroll. Use a
 * Tooltip for a hover-only label and a Dialog for a page-level task.
 */
export interface PopoverRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** @default false */
  modal?: boolean;
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../popper/composables/context';
import { providePopoverContext } from '../composables/context';
import { usePopover } from '../composables/usePopover';

const props = withDefaults(defineProps<PopoverRootProps>(), { open: undefined, modal: undefined });

const emit = defineEmits<{ 'update:open': [open: boolean] }>();

defineSlots<{
  default?: (props: { open: boolean; close: () => void }) => unknown;
}>();

const api = usePopover({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  modal: () => props.modal,
  onChange: open => emit('update:open', open),
});

providePopoverContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open });

const { open: isOpen } = api;
const close = () => api.setOpen(false, { reason: 'close', source: 'api' });
</script>

<template>
  <slot :open="isOpen" :close="close" />
</template>
