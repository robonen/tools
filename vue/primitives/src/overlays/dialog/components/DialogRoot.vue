<script lang="ts">
/**
 * A window over the page (WAI-ARIA dialog), modal by default. Holds the open
 * state (`v-model:open` or `defaultOpen`) and ties the parts together; it
 * renders no element. A modal dialog traps focus, hides the rest of the page
 * from assistive technology, blocks pointer events outside it and locks page
 * scroll; `modal: false` makes a window the page stays usable around.
 */
export interface DialogRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** @default true */
  modal?: boolean;
}
</script>

<script setup lang="ts">
import { provideDialogContext } from '../composables/context';
import { useDialog } from '../composables/useDialog';

const props = withDefaults(defineProps<DialogRootProps>(), { open: undefined, modal: undefined });

const emit = defineEmits<{ 'update:open': [open: boolean] }>();

defineSlots<{
  default?: (props: { open: boolean; close: () => void }) => unknown;
}>();

const api = useDialog({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  modal: () => props.modal,
  onChange: open => emit('update:open', open),
});

provideDialogContext(api);
defineExpose({ open: api.open });

const { open: isOpen } = api;
const close = () => api.setOpen(false, { reason: 'close', source: 'api' });
</script>

<template>
  <slot :open="isOpen" :close="close" />
</template>
