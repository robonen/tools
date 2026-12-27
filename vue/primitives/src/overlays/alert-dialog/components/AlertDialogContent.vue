<script lang="ts">
import type { DialogContentEmits, DialogContentProps } from '../../dialog/components/DialogContent.vue';

/**
 * The alert window: a `role="alertdialog"` named by its title and described
 * by its description. Clicks and focus outside do not close it (the events
 * are emitted already prevented); Escape and the answers do. On open, focus
 * goes to `AlertDialogCancel` unless `openAutoFocus` is prevented.
 */
export interface AlertDialogContentProps extends Omit<DialogContentProps, 'role'> {}
export type AlertDialogContentEmits = DialogContentEmits;
</script>

<script setup lang="ts">
import { injectAlertDialogContext } from '../composables/context';
import { useAlertDialogContent } from '../composables/useAlertDialogContent';

const props = withDefaults(defineProps<AlertDialogContentProps>(), { forceMount: undefined, as: 'div' });
const emit = defineEmits<AlertDialogContentEmits>();

const { rendered, element, parts: { content } } = useAlertDialogContent({
  dialog: injectAlertDialogContext(),
  forceMount: () => props.forceMount,
  onOpenAutoFocus: event => emit('openAutoFocus', event),
  onCloseAutoFocus: event => emit('closeAutoFocus', event),
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
  onDismiss: () => emit('dismiss'),
});

defineExpose({ element });
</script>

<template>
  <div v-if="as === 'div' && rendered" v-bind="content" :ref="content.ref">
    <slot />
  </div>
  <component :is="as" v-else-if="as !== 'div' && rendered" v-bind="content" :ref="content.ref">
    <slot />
  </component>
</template>
