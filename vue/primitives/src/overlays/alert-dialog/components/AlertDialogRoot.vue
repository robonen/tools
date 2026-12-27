<script lang="ts">
/**
 * A dialog that interrupts with something that needs an answer: deleting
 * data, discarding changes. Always modal; its `AlertDialogContent` is a
 * `role="alertdialog"` that clicks outside do not close, with focus on
 * `AlertDialogCancel` when it opens. Holds the open state (`v-model:open`);
 * renders no element. For content that does not demand an answer, use a dialog.
 */
export interface AlertDialogRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. */
  defaultOpen?: boolean;
}
</script>

<script setup lang="ts">
import { provideDialogContext } from '../../dialog/composables/context';
import { provideAlertDialogContext } from '../composables/context';
import { useAlertDialog } from '../composables/useAlertDialog';

const props = withDefaults(defineProps<AlertDialogRootProps>(), { open: undefined });

const emit = defineEmits<{ 'update:open': [open: boolean] }>();

defineSlots<{
  default?: (props: { open: boolean; close: () => void }) => unknown;
}>();

const api = useAlertDialog({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  onChange: open => emit('update:open', open),
});

// The dialog parts (trigger, portal, overlay, title, description) serve it as they are.
provideDialogContext(api);
provideAlertDialogContext(api);
defineExpose({ open: api.open });

const { open: isOpen } = api;
const close = () => api.setOpen(false, { reason: 'close', source: 'api' });
</script>

<template>
  <slot :open="isOpen" :close="close" />
</template>
