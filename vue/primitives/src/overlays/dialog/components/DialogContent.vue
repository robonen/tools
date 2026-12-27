<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The dialog window. In the page while open and during its exit animation or
 * transition. Focus moves into it on open (its first tabbable element, or
 * itself) and back to the trigger on close; Escape and outside interactions
 * close it. Each of those emits a cancelable event first: call
 * `event.preventDefault()` to keep the dialog open, or to keep focus where
 * it is.
 */
export interface DialogContentProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: boolean;
  /** `'alertdialog'` for a dialog that needs an answer. @default 'dialog' */
  role?: 'dialog' | 'alertdialog';
  /** The element to render. @default 'div' */
  as?: string | Component;
}

export interface DialogContentEmits {
  /** Before focus moves in on open. */
  openAutoFocus: [event: Event];
  /** Before focus returns to the trigger on close. */
  closeAutoFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  /** Focus moved outside (closes a non-modal dialog). */
  focusOutside: [event: FocusEvent];
  /** A pointer down or focus outside, emitted before the two above. */
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  /** Escape or an outside interaction nobody prevented is closing the dialog. */
  dismiss: [];
}
</script>

<script setup lang="ts">
import { injectDialogContext } from '../composables/context';
import { useDialogContent } from '../composables/useDialogContent';


const props = withDefaults(defineProps<DialogContentProps>(), { forceMount: undefined, as: 'div' });
const emit = defineEmits<DialogContentEmits>();

const { rendered, element, parts: { content } } = useDialogContent({
  dialog: injectDialogContext(),
  forceMount: () => props.forceMount,
  role: () => props.role,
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
