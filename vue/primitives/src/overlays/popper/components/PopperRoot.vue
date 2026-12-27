<script lang="ts">
/**
 * The building block of anchored overlays: holds the anchor that
 * `PopperContent` is placed against. Renders no element; wrap a
 * `PopperAnchor` and a `PopperContent` in it.
 */
// It renders only its slot and takes no props.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PopperRootProps {}
</script>

<script setup lang="ts">
import { providePopperContext } from '../composables/context';
import { usePopper } from '../composables/usePopper';

defineProps<PopperRootProps>();

providePopperContext(usePopper());
</script>

<template>
  <slot />
</template>
