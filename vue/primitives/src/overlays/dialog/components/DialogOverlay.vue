<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The layer behind a modal dialog that covers the page; rendered only for
 * modal dialogs, while open and during its exit animation. Put it in the
 * portal next to the content.
 */
export interface DialogOverlayProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectDialogContext } from '../composables/context';
import { useDialogOverlay } from '../composables/useDialogOverlay';


const props = withDefaults(defineProps<DialogOverlayProps>(), { forceMount: undefined, as: 'div' });

const { rendered, parts: { overlay } } = useDialogOverlay({ dialog: injectDialogContext(), forceMount: () => props.forceMount });
</script>

<template>
  <div v-if="as === 'div' && rendered" v-bind="overlay" :ref="overlay.ref">
    <slot />
  </div>
  <component :is="as" v-else-if="as !== 'div' && rendered" v-bind="overlay" :ref="overlay.ref">
    <slot />
  </component>
</template>
