<script lang="ts">
import type { DialogOverlayProps } from '../../dialog/components/DialogOverlay.vue';

/**
 * The layer behind a modal drawer; fades with the drag (and with snap points,
 * from `fadeFromIndex` on). Not rendered for a non-modal drawer.
 */
export interface DrawerOverlayProps extends DialogOverlayProps {}
</script>

<script setup lang="ts">
import { injectDrawerContext } from '../composables/context';
import { useDrawerOverlay } from '../composables/useDrawerOverlay';

const props = withDefaults(defineProps<DrawerOverlayProps>(), { forceMount: undefined, as: 'div' });

const { rendered, parts: { overlay } } = useDrawerOverlay({ drawer: injectDrawerContext(), forceMount: () => props.forceMount });
</script>

<template>
  <div v-if="as === 'div' && rendered" v-bind="overlay" :ref="overlay.ref">
    <slot />
  </div>
  <component :is="as" v-else-if="as !== 'div' && rendered" v-bind="overlay" :ref="overlay.ref">
    <slot />
  </component>
</template>
